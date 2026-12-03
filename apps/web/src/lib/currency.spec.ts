import { describe, expect, it } from 'vitest';
import { formatCentsToBRL, parseBRLInputToCents } from './currency';

describe('currency utils', () => {
  it('formata centavos em BRL', () => {
    expect(formatCentsToBRL(125090).replace(/\u00a0/g, ' ')).toBe('R$ 1.250,90');
    expect(formatCentsToBRL(0).replace(/\u00a0/g, ' ')).toBe('R$ 0,00');
  });

  it('converte entradas em BRL para centavos inteiros', () => {
    expect(parseBRLInputToCents('45,90')).toBe(4590);
    expect(parseBRLInputToCents('R$ 1.250,90')).toBe(125090);
    expect(parseBRLInputToCents('100')).toBe(10000);
    expect(parseBRLInputToCents('')).toBe(0);
  });
});
