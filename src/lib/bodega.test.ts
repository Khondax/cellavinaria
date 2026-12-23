import { describe, expect, it } from 'vitest';
import {
  agruparPorVino,
  cantidad,
  contarBotellas,
  describirEstado,
  estadoEnAnio,
  formatPosiciones,
  normalizar,
  titularDelAnio,
} from './bodega';

describe('agruparPorVino', () => {
  const porVino = agruparPorVino({
    santander: { 1: 'adaro', 2: null, 3: 'elite', 4: 'adaro' },
    'gran-canaria': { 1: null, 7: 'adaro' },
  });

  it('reúne las posiciones de un vino, también entre vinotecas', () => {
    expect([...porVino.keys()]).toEqual(['adaro', 'elite']);
    expect(porVino.get('adaro')).toEqual([
      { vinotecaId: 'santander', posiciones: [1, 4] },
      { vinotecaId: 'gran-canaria', posiciones: [7] },
    ]);
  });

  it('cuenta las botellas, en total o en las vinotecas elegidas', () => {
    const adaro = porVino.get('adaro')!;
    expect(contarBotellas(adaro)).toBe(3);
    expect(contarBotellas(adaro, ['gran-canaria'])).toBe(1);
    expect(contarBotellas([])).toBe(0);
  });
});

describe('textos', () => {
  it('normaliza acentos y mayúsculas', () => {
    expect(normalizar('Marqués de Riscal')).toBe('marques de riscal');
    expect(normalizar('Viñedos · Châteauneuf')).toBe('vinedos · chateauneuf');
  });

  it('concuerda cantidades y posiciones', () => {
    expect(cantidad(1, 'botella')).toBe('1 botella');
    expect(cantidad(0, 'botella')).toBe('0 botellas');
    expect(formatPosiciones([11])).toBe('Posición 11');
    expect(formatPosiciones([11, 13, 15])).toBe('Posiciones 11, 13 y 15');
  });
});

describe('ventana de consumo', () => {
  const ventana = { inicio: 2026, fin: 2029 };

  it.each([
    [2025, 'pronto'],
    [2026, 'en-momento'],
    [2027, 'en-momento'],
    [2028, 'acaba'],
    [2029, 'acaba'],
    [2030, 'pasada'],
  ])('en %i está «%s»', (anio, estado) => {
    expect(estadoEnAnio(ventana, anio)).toBe(estado);
  });

  it('describe el estado con texto', () => {
    expect(describirEstado(ventana, 2028)).toBe('en su momento en 2028, solo hasta 2029');
    expect(describirEstado(ventana, 2030)).toBe('en 2030 ya ha pasado, acababa en 2029');
  });
});

describe('titularDelAnio', () => {
  const a27 = { inicio: 2026, fin: 2027 };
  const a26 = { inicio: 2025, fin: 2026 };
  const largo = { inicio: 2026, fin: 2032 };

  it.each([
    [[a27, a27, a27, largo, largo], '5 botellas están en su momento. 3 de ellas, solo hasta 2027.'],
    [[a27, largo], '2 botellas están en su momento. 1 de ellas, solo hasta 2027.'],
    [[a26, a27, largo], '3 botellas están en su momento. 2 de ellas, solo hasta 2026 o 2027.'],
    [[a27, a27], '2 botellas están en su momento, pero solo hasta 2027.'],
    [[a27], '1 botella está en su momento, pero solo hasta 2027.'],
    [[largo], '1 botella está en su momento.'],
    [[], 'Ninguna botella está en su momento.'],
  ])('concuerda en el año actual (%#)', (ventanas, titular) => {
    expect(titularDelAnio(ventanas, 2026, 2026)).toBe(titular);
  });

  it('usa el futuro al adelantar el año', () => {
    expect(titularDelAnio([largo, largo], 2028, 2026)).toBe(
      'En 2028, 2 botellas estarán en su momento.'
    );
    expect(titularDelAnio([largo], 2032, 2026)).toBe(
      'En 2032, 1 botella estará en su momento, pero solo hasta 2032.'
    );
    expect(titularDelAnio([largo], 2040, 2026)).toBe(
      'En 2040, ninguna botella estará en su momento.'
    );
  });
});
