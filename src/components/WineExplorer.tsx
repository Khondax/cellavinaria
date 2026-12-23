import type { ComponentChildren } from 'preact';
import { useMemo, useState, useEffect, useRef } from 'preact/hooks';
import { VARIEDAD_META, formatPrecio, formatFechaToma, type Variedad } from '../lib/wine';
import {
  cantidad,
  contarBotellas,
  formatPosiciones,
  normalizar,
  type Ubicacion,
} from '../lib/bodega';
import MiniRack from './MiniRack';

export interface WineItem {
  id: string;
  nombre: string;
  tipoUva: string;
  uvas: string[];
  variedad: Variedad;
  bodega: string;
  region: string;
  pais: string;
  precio: number | null;
  puntuacion: number | null;
  fechaInicio: number;
  fechaFin: number;
  ubicaciones: Ubicacion[];
  imagen: string | null;
}

export interface VinotecaMeta {
  id: string;
  nombre: string;
  capacidad: number;
  columnas: number;
  layout: number[][];
}

interface Props {
  wines: WineItem[];
  vinotecas: VinotecaMeta[];
}

interface Filters {
  q: string;
  tipoUva: string[];
  variedad: string[];
  region: string[];
  pais: string[];
  bodega: string[];
  vinoteca: string[];
  anio: number | null;
  /** Toda la biblioteca, no solo lo que hay en bodega */
  todos: boolean;
}

const uniq = (arr: string[]) => [...new Set(arr)].sort((a, b) => a.localeCompare(b, 'es'));

export default function WineExplorer({ wines, vinotecas }: Props) {
  const vinotecaById = useMemo(
    () => Object.fromEntries(vinotecas.map((v) => [v.id, v])),
    [vinotecas],
  );

  // Límites de los rangos
  const anioBounds = useMemo(() => {
    const inicios = wines.map((w) => w.fechaInicio);
    const fines = wines.map((w) => w.fechaFin);
    return { min: Math.min(...inicios), max: Math.max(...fines) };
  }, [wines]);

  const defaults: Filters = {
    q: '',
    tipoUva: [],
    variedad: [],
    region: [],
    pais: [],
    bodega: [],
    vinoteca: [],
    anio: null,
    todos: false,
  };

  const [filters, setFilters] = useState<Filters>(defaults);
  const [panelOpen, setPanelOpen] = useState(false);
  const [masAbierto, setMasAbierto] = useState(false);

  const enBodega = useMemo(() => wines.filter((w) => w.ubicaciones.length > 0), [wines]);
  const visibles = filters.todos ? wines : enBodega;

  // Opciones de los vinos visibles, más las ya elegidas para poder quitarlas siempre
  const options = useMemo(
    () => ({
      tipoUva: uniq([...visibles.flatMap((w) => w.uvas), ...filters.tipoUva]),
      region: uniq([...visibles.map((w) => w.region), ...filters.region]),
      pais: uniq([...visibles.map((w) => w.pais), ...filters.pais]),
      bodega: uniq([...visibles.map((w) => w.bodega), ...filters.bodega]),
      variedad: uniq([...visibles.map((w) => w.variedad), ...filters.variedad]),
      vinoteca: vinotecas.map((v) => v.id),
    }),
    [visibles, vinotecas, filters],
  );

  // Inicializar desde la URL (una sola vez)
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if ([...p.keys()].length === 0) return;
    const csv = (k: string) => (p.get(k) ? p.get(k)!.split(',').filter(Boolean) : []);
    setFilters((f) => ({
      ...f,
      q: p.get('q') ?? '',
      tipoUva: csv('uva'),
      variedad: csv('variedad'),
      region: csv('region'),
      pais: csv('pais'),
      bodega: csv('bodega'),
      vinoteca: csv('vinoteca'),
      anio: Number(p.get('anio')) || null,
      todos: p.get('ver') === 'todos',
    }));
    setMasAbierto(['uva', 'region', 'pais', 'bodega'].some((k) => csv(k).length > 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sincronizar filtros → URL, y guardarlos para el «Volver al listado» de las fichas
  useEffect(() => {
    const p = new URLSearchParams();
    if (filters.todos) p.set('ver', 'todos');
    if (filters.q) p.set('q', filters.q);
    if (filters.tipoUva.length) p.set('uva', filters.tipoUva.join(','));
    if (filters.variedad.length) p.set('variedad', filters.variedad.join(','));
    if (filters.region.length) p.set('region', filters.region.join(','));
    if (filters.pais.length) p.set('pais', filters.pais.join(','));
    if (filters.bodega.length) p.set('bodega', filters.bodega.join(','));
    if (filters.vinoteca.length) p.set('vinoteca', filters.vinoteca.join(','));
    if (filters.anio != null) p.set('anio', String(filters.anio));
    const qs = p.toString();
    const url = qs ? `?${qs}` : window.location.pathname;
    window.history.replaceState(null, '', url);
    sessionStorage.setItem('vinos:query', qs);
  }, [filters]);

  const toggle = (key: keyof Filters, value: string) =>
    setFilters((f) => {
      const list = f[key] as string[];
      return {
        ...f,
        [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value],
      };
    });

  const buscarRef = useRef<HTMLInputElement>(null);
  const filtrosRef = useRef<HTMLButtonElement>(null);
  const resultadosRef = useRef<HTMLElement>(null);

  /** Quita los filtros sin cambiar de vista y deja el foco en el buscador (o en «Filtros» si está plegado). */
  const reset = () => {
    setFilters((f) => ({ ...defaults, todos: f.todos }));
    setMasAbierto(false);
    const buscarVisible = buscarRef.current?.offsetParent != null;
    (buscarVisible ? buscarRef : filtrosRef).current?.focus();
  };

  const verResultados = () => {
    setPanelOpen(false);
    // Tras el render, para que el desplazamiento cuente con el panel ya plegado
    requestAnimationFrame(() => resultadosRef.current?.focus());
  };

  const coincidentes = useMemo(() => {
    const q = normalizar(filters.q.trim());
    return wines.filter((w) => {
      if (q) {
        const hay = normalizar(`${w.nombre} ${w.bodega} ${w.tipoUva} ${w.region} ${w.pais}`);
        if (!hay.includes(q)) return false;
      }
      if (filters.tipoUva.length && !w.uvas.some((u) => filters.tipoUva.includes(u)))
        return false;
      if (filters.variedad.length && !filters.variedad.includes(w.variedad)) return false;
      if (filters.region.length && !filters.region.includes(w.region)) return false;
      if (filters.pais.length && !filters.pais.includes(w.pais)) return false;
      if (filters.bodega.length && !filters.bodega.includes(w.bodega)) return false;
      if (
        filters.vinoteca.length &&
        !w.ubicaciones.some((u) => filters.vinoteca.includes(u.vinotecaId))
      )
        return false;
      if (filters.anio != null && !(w.fechaInicio <= filters.anio && filters.anio <= w.fechaFin))
        return false;
      return true;
    });
  }, [wines, filters]);

  const filtered = filters.todos
    ? coincidentes
    : coincidentes.filter((w) => w.ubicaciones.length > 0);
  const botellas = contarBotellas(
    filtered.flatMap((w) => w.ubicaciones),
    filters.vinoteca,
  );
  const recuento = `${cantidad(filtered.length, 'vino')} · ${cantidad(botellas, 'botella')}${
    filters.todos ? ' en bodega' : ''
  }`;

  const masActivos =
    filters.tipoUva.length +
    filters.region.length +
    filters.pais.length +
    filters.bodega.length;
  const activeCount =
    (filters.q ? 1 : 0) +
    masActivos +
    filters.variedad.length +
    filters.vinoteca.length +
    (filters.anio != null ? 1 : 0);

  return (
    <div class="lg:grid lg:grid-cols-[19rem_1fr] lg:gap-8">
      {/* Botón filtros (móvil) */}
      <div class="mb-4 flex items-center justify-between lg:hidden">
        <button
          ref={filtrosRef}
          type="button"
          onClick={() => setPanelOpen((o) => !o)}
          aria-expanded={panelOpen}
          class="inline-flex min-h-11 items-center gap-2 rounded-full border border-wine-200 bg-white px-5 text-sm font-medium text-wine-800 shadow-sm"
        >
          Filtros
          {activeCount > 0 && (
            <span class="rounded-full bg-wine-700 px-2 text-xs text-cream-50">{activeCount}</span>
          )}
        </button>
        <p class="text-sm text-wine-900/70" aria-live="polite">
          {recuento}
        </p>
      </div>

      {/* Panel de filtros */}
      <aside
        class={`${panelOpen ? 'block' : 'hidden'} mb-8 lg:mb-0 lg:block`}
        aria-label="Filtros de búsqueda"
      >
        <div class="space-y-5 rounded-2xl border border-cream-300 bg-white/70 p-5 shadow-sm lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:overscroll-contain">
          <div class="flex items-center justify-between">
            <h2 class="font-display text-xl font-semibold text-wine-800">Buscador</h2>
            {activeCount > 0 && (
              <button
                type="button"
                onClick={reset}
                class="min-h-11 px-2 text-xs font-medium text-wine-600 underline lg:min-h-0 underline-offset-2 hover:text-wine-800"
              >
                Limpiar ({activeCount})
              </button>
            )}
          </div>

          {/* Búsqueda por texto */}
          <div>
            <label for="q" class="mb-1 block text-sm font-medium text-wine-900/80">
              Buscar
            </label>
            <input
              ref={buscarRef}
              id="q"
              type="search"
              value={filters.q}
              onInput={(e) => setFilters((f) => ({ ...f, q: (e.target as HTMLInputElement).value }))}
              placeholder="Nombre, bodega, uva…"
              class="min-h-11 w-full rounded-lg border border-wine-900/50 bg-cream-50 px-3 py-2 text-base text-wine-950 lg:min-h-0 lg:text-sm placeholder:text-wine-900/70"
            />
          </div>

          <ChipGroup
            label="Variedad"
            options={options.variedad}
            selected={filters.variedad}
            onToggle={(v) => toggle('variedad', v)}
            renderLabel={(v) => VARIEDAD_META[v as Variedad]?.label ?? v}
          />

          <ChipGroup
            label="Vinoteca"
            options={options.vinoteca}
            selected={filters.vinoteca}
            onToggle={(v) => toggle('vinoteca', v)}
            renderLabel={(v) => vinotecaById[v]?.nombre ?? v}
          />

          {/* Fecha de toma */}
          <div>
            <label for="anio" class="mb-1 block text-sm font-medium text-wine-900/80">
              Año de consumo
            </label>
            <select
              id="anio"
              value={filters.anio ?? ''}
              onChange={(e) => {
                const v = (e.target as HTMLSelectElement).value;
                setFilters((f) => ({ ...f, anio: v ? Number(v) : null }));
              }}
              class="min-h-11 w-full rounded-lg border border-wine-900/50 bg-cream-50 px-3 py-2 text-base text-wine-950 lg:min-h-0 lg:text-sm"
            >
              <option value="">Cualquier año</option>
              {Array.from(
                { length: anioBounds.max - anioBounds.min + 1 },
                (_, i) => anioBounds.min + i,
              ).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <details
            open={masAbierto}
            onToggle={(e) => setMasAbierto(e.currentTarget.open)}
            class="border-t border-cream-300 pt-3 lg:mb-0"
          >
            <summary class="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-wine-800 lg:min-h-8">
              <span aria-hidden="true" class={`transition-transform ${masAbierto ? 'rotate-90' : ''}`}>
                ›
              </span>
              Más filtros
              {masActivos > 0 && (
                <span class="rounded-full bg-wine-700 px-2 text-xs text-cream-50">{masActivos}</span>
              )}
            </summary>
            <div class="mt-3 space-y-5">
            <ChipGroup
              label="Tipo de uva"
              options={options.tipoUva}
              selected={filters.tipoUva}
              onToggle={(v) => toggle('tipoUva', v)}
              capitalize
            />
  
            <ChipGroup
              label="Región"
              options={options.region}
              selected={filters.region}
              onToggle={(v) => toggle('region', v)}
            />
  
            <ChipGroup
              label="País"
              options={options.pais}
              selected={filters.pais}
              onToggle={(v) => toggle('pais', v)}
            />
  
            <ChipGroup
              label="Bodega"
              options={options.bodega}
              selected={filters.bodega}
              onToggle={(v) => toggle('bodega', v)}
            />
            </div>
          </details>

          <button
            type="button"
            onClick={verResultados}
            class="min-h-11 w-full rounded-full bg-wine-700 px-4 text-sm font-semibold text-cream-50 hover:bg-wine-800 lg:hidden"
          >
            Ver {cantidad(filtered.length, 'vino')}
          </button>
        </div>
      </aside>

      {/* Resultados */}
      <section
        ref={resultadosRef}
        tabIndex={-1}
        aria-label="Resultados"
        class="scroll-mt-28 focus:outline-none"
      >
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Vinos que se muestran"
            class="inline-flex rounded-full border border-cream-400 bg-white/70 p-1"
          >
            {[
              { label: 'En bodega', total: enBodega.length, todos: false },
              { label: 'Todos', total: wines.length, todos: true },
            ].map(({ label, total, todos }) => (
              <button
                key={label}
                type="button"
                aria-pressed={filters.todos === todos}
                onClick={() => setFilters((f) => ({ ...f, todos }))}
                class={`min-h-11 rounded-full px-4 text-sm font-medium transition-colors lg:min-h-9 ${
                  filters.todos === todos
                    ? 'bg-wine-700 text-cream-50'
                    : 'text-wine-900/80 hover:text-wine-700'
                }`}
              >
                {label} ({total})
              </button>
            ))}
          </div>
          <p class="hidden text-sm text-wine-900/70 lg:block" aria-live="polite">
            {recuento}
          </p>
        </div>

        {filtered.length > 0 ? (
          <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {filtered.map((w) => (
              <WineCardView key={w.id} wine={w} vinotecaById={vinotecaById} />
            ))}
          </div>
        ) : (
          <div class="rounded-2xl border border-dashed border-cream-400 bg-white/50 px-4 py-16 text-center">
            <p class="text-lg text-wine-900/70">
              Ningún vino{filters.todos ? '' : ' en bodega'} coincide con los filtros.
            </p>
            <div class="mt-4 flex flex-wrap justify-center gap-3">
              {coincidentes.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setFilters((f) => ({ ...f, todos: true }));
                    resultadosRef.current?.focus();
                  }}
                  class="min-h-11 rounded-full bg-wine-700 px-5 text-sm font-medium text-cream-50 hover:bg-wine-800"
                >
                  Ver {cantidad(coincidentes.length, 'vino')} en «Todos»
                </button>
              )}
              <button
                type="button"
                onClick={reset}
                class="min-h-11 rounded-full border border-wine-700 px-5 text-sm font-medium text-wine-700 hover:bg-wine-50"
              >
                Limpiar filtros
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

/* ----------------------------------------------------------- Subcomponentes */

interface ChipGroupProps {
  label: string;
  options: string[];
  selected: string[];
  onToggle: (v: string) => void;
  renderLabel?: (v: string) => string;
  capitalize?: boolean;
}

function ChipGroup({ label, options, selected, onToggle, renderLabel, capitalize }: ChipGroupProps) {
  if (options.length === 0) return null;
  return (
    <fieldset>
      <legend class="mb-1.5 text-sm font-medium text-wine-900/80">{label}</legend>
      <div class="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const on = selected.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(opt)}
              class={`min-h-11 rounded-full border px-4 text-sm font-medium transition-colors lg:min-h-8 lg:px-3 lg:text-xs ${
                on
                  ? 'border-wine-700 bg-wine-700 text-cream-50'
                  : 'border-cream-300 bg-cream-50 text-wine-900/80 hover:border-wine-300 hover:text-wine-800'
              } ${capitalize ? 'capitalize' : ''}`}
            >
              {renderLabel ? renderLabel(opt) : opt}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

interface WineCardProps {
  wine: WineItem;
  vinotecaById: Record<string, VinotecaMeta>;
}

function WineCardView({ wine, vinotecaById }: WineCardProps) {
  const meta = VARIEDAD_META[wine.variedad] ?? VARIEDAD_META.otro;
  const botellas = contarBotellas(wine.ubicaciones);
  return (
    <a
      href={`/vinos/${wine.id}`}
      aria-label={`Ver ficha de ${wine.nombre}, ${
        botellas > 0 ? cantidad(botellas, 'botella') : 'no está en bodega'
      }`}
      class="reveal flex flex-col overflow-hidden rounded-2xl border border-cream-300 bg-white/80 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
    >
      {/* Cabecera con foto o botella */}
      <div class="flex items-start gap-4 border-b border-cream-200 bg-gradient-to-br from-cream-50 to-cream-100 p-5">
        <div class="flex h-20 w-14 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white/70 text-4xl shadow-inner">
          {wine.imagen ? (
            <img
              src={wine.imagen}
              alt={`Botella de ${wine.nombre}`}
              class="h-full w-full object-contain"
              loading="lazy"
            />
          ) : (
            <span aria-hidden="true">{meta.emoji}</span>
          )}
        </div>
        <div class="min-w-0 flex-1">
          <div class="mb-1.5 flex items-center justify-between gap-2">
            <span
              class={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badge}`}
            >
              <span class={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
              {meta.label}
            </span>
            {botellas > 0 && (
              <span class="text-sm font-semibold text-wine-800">{cantidad(botellas, 'botella')}</span>
            )}
          </div>
          <h3 class="font-display text-lg font-semibold leading-tight text-wine-900">
            {wine.nombre}
          </h3>
          <p class="truncate text-sm text-wine-900/70">{wine.bodega}</p>
        </div>
      </div>

      <dl class="grid grid-cols-2 gap-x-3 gap-y-2 p-5 text-sm">
        <Dato label="Uva" class="col-span-2 capitalize">
          {wine.tipoUva}
        </Dato>
        <Dato label="Origen">
          {wine.region}, {wine.pais}
        </Dato>
        <Dato label="Consumo" class="tabular-nums">
          {formatFechaToma({ inicio: wine.fechaInicio, fin: wine.fechaFin })}
        </Dato>
        {wine.puntuacion != null && <Dato label="Puntuación">★ {wine.puntuacion}/10</Dato>}
        {wine.precio != null && <Dato label="Precio">{formatPrecio(wine.precio)}</Dato>}
      </dl>

      {/* Ubicación: ocupa el alto sobrante para que la fila de tarjetas quede pareja */}
      <div class="flex flex-1 flex-col justify-center gap-4 border-t border-cream-200 bg-cream-50 px-5 py-4">
        {wine.ubicaciones.length === 0 && (
          <p class="text-sm text-wine-900/70">No está en bodega</p>
        )}
        {wine.ubicaciones.map(({ vinotecaId, posiciones }) => {
          const vinoteca = vinotecaById[vinotecaId];
          return (
            <div key={vinotecaId} class="flex items-center justify-between gap-3">
              <div class="min-w-0">
                <p class="text-sm font-medium text-wine-800">{vinoteca.nombre}</p>
                <p class="text-xs text-wine-900/70">{formatPosiciones(posiciones)}</p>
              </div>
              <div class="w-[72px] flex-shrink-0">
                <MiniRack
                  layout={vinoteca.layout}
                  posiciones={posiciones}
                  columnas={vinoteca.columnas}
                />
              </div>
            </div>
          );
        })}
      </div>
    </a>
  );
}

interface DatoProps {
  label: string;
  class?: string;
  children: ComponentChildren;
}

function Dato({ label, class: className = '', children }: DatoProps) {
  return (
    <div class={className}>
      <dt class="text-xs uppercase tracking-wide text-wine-900/70">{label}</dt>
      <dd class="text-wine-900/85">{children}</dd>
    </div>
  );
}
