import type { VinotecaId } from '../data/inventory';

/** Posiciones que ocupa un vino dentro de una vinoteca. */
export interface Ubicacion {
  vinotecaId: VinotecaId;
  posiciones: number[];
}

/** Agrupa el inventario por vino: slug → sus posiciones en cada vinoteca donde esté. */
export function agruparPorVino(
  inventario: Record<VinotecaId, Record<number, string | null>>
): Map<string, Ubicacion[]> {
  const porVino = new Map<string, Ubicacion[]>();
  for (const vinotecaId of Object.keys(inventario) as VinotecaId[]) {
    for (const [posicion, slug] of Object.entries(inventario[vinotecaId])) {
      if (!slug) continue;
      const ubicaciones = porVino.get(slug) ?? [];
      porVino.set(slug, ubicaciones);
      const ubicacion = ubicaciones.find((u) => u.vinotecaId === vinotecaId);
      if (ubicacion) ubicacion.posiciones.push(Number(posicion));
      else ubicaciones.push({ vinotecaId, posiciones: [Number(posicion)] });
    }
  }
  return porVino;
}

/** Suma las botellas de unas ubicaciones; con `vinotecas`, solo las que están en ellas. */
export function contarBotellas(ubicaciones: Ubicacion[], vinotecas: string[] = []): number {
  return ubicaciones
    .filter((u) => vinotecas.length === 0 || vinotecas.includes(u.vinotecaId))
    .reduce((total, u) => total + u.posiciones.length, 0);
}

/** Texto en minúsculas y sin diacríticos, para comparar búsquedas. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();
}

/** Cantidad con su nombre concordado: «1 botella», «3 botellas». */
export function cantidad(n: number, singular: string, plural = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

/** Enumera posiciones: «Posición 11», «Posiciones 11, 13 y 15». */
export function formatPosiciones(posiciones: number[]): string {
  const lista = new Intl.ListFormat('es').format(posiciones.map(String));
  return `${posiciones.length === 1 ? 'Posición' : 'Posiciones'} ${lista}`;
}

/** Ventana de consumo de una botella, en años y con ambos extremos incluidos. */
export interface Ventana {
  inicio: number;
  fin: number;
}

/** `acaba`: en su momento, pero su ventana termina ese año o el siguiente. */
export type EstadoConsumo = 'pronto' | 'en-momento' | 'acaba' | 'pasada';

/** Estado de una botella en un año dado. */
export function estadoEnAnio({ inicio, fin }: Ventana, anio: number): EstadoConsumo {
  if (anio < inicio) return 'pronto';
  if (anio > fin) return 'pasada';
  return fin <= anio + 1 ? 'acaba' : 'en-momento';
}

/** Describe el estado de una botella: «en su momento en 2026, solo hasta 2027». */
export function describirEstado(ventana: Ventana, anio: number): string {
  switch (estadoEnAnio(ventana, anio)) {
    case 'pronto':
      return `en ${anio} aún es pronto, empieza en ${ventana.inicio}`;
    case 'pasada':
      return `en ${anio} ya ha pasado, acababa en ${ventana.fin}`;
    case 'acaba':
      return `en su momento en ${anio}, solo hasta ${ventana.fin}`;
    case 'en-momento':
      return `en su momento en ${anio}, hasta ${ventana.fin}`;
  }
}

/** Titular de la portada: cuántas botellas están en su momento en `anio` y cuáles se acaban. */
export function titularDelAnio(ventanas: Ventana[], anio: number, anioActual: number): string {
  const estados = ventanas.map((v) => estadoEnAnio(v, anio));
  const acaban = ventanas.filter((_, i) => estados[i] === 'acaba');
  const listas = estados.filter((e) => e === 'en-momento').length + acaban.length;

  const futuro = anio > anioActual;
  const sujeto = listas === 0 ? 'ninguna botella' : cantidad(listas, 'botella');
  const verbo = futuro
    ? listas > 1
      ? 'estarán'
      : 'estará'
    : listas > 1
      ? 'están'
      : 'está';
  const frase = `${futuro ? `En ${anio}, ${sujeto}` : sujeto.replace(/^n/, 'N')} ${verbo} en su momento`;
  if (acaban.length === 0) return `${frase}.`;

  const fines = [...new Set(acaban.map((v) => v.fin))].sort((a, b) => a - b).join(' o ');
  return acaban.length === listas
    ? `${frase}, pero solo hasta ${fines}.`
    : `${frase}. ${acaban.length} de ellas, solo hasta ${fines}.`;
}
