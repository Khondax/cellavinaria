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
