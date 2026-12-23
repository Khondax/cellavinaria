import { describe, expect, it } from 'vitest';
import { agruparPorVino, cantidad, contarBotellas, formatPosiciones, normalizar } from './bodega';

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
