import { describe, expect, it } from 'vitest';
import { calcularSimulacao } from './calculo';

describe('calcularSimulacao', () => {
  it('calcula o valor sem desconto pelo consumo', () => {
    const resultado = calcularSimulacao({ consumoKwh: 300, tarifa: 1, tipoLigacao: 'monofasico', desconto: 15 });
    expect(resultado.valorSemDesconto).toBe(300);
  });

  it('exemplo 1 do README: monofásico, 300 kWh, R$ 1,00, 15%', () => {
    const resultado = calcularSimulacao({ consumoKwh: 300, tarifa: 1, tipoLigacao: 'monofasico', desconto: 15 });
    expect(resultado.valorSemDesconto).toBeCloseTo(300, 2);
    expect(resultado.valorComDesconto).toBeCloseTo(259.5, 2);
    expect(resultado.economiaMensal).toBeCloseTo(40.5, 2);
    expect(resultado.economiaAnual).toBeCloseTo(486, 2);
  });

  it('exemplo 2 do README: trifásico, 80 kWh, R$ 1,00, 20% (consumo abaixo da disponibilidade)', () => {
    const resultado = calcularSimulacao({ consumoKwh: 80, tarifa: 1, tipoLigacao: 'trifasico', desconto: 20 });
    expect(resultado.valorSemDesconto).toBeCloseTo(100, 2);
    expect(resultado.valorComDesconto).toBeCloseTo(100, 2);
    expect(resultado.economiaMensal).toBeCloseTo(0, 2);
    expect(resultado.economiaAnual).toBeCloseTo(0, 2);
  });
});
