import { describe, expect, it } from 'vitest';
import { calcularSimulacao } from './calculo';

describe('calcularSimulacao', () => {
  it('calcula o valor sem desconto pelo consumo', () => {
    const resultado = calcularSimulacao({ consumoKwh: 300, tarifa: 1, tipoLigacao: 'monofasico', desconto: 15 });
    expect(resultado.valorSemDesconto).toBe(300);
  });
});
