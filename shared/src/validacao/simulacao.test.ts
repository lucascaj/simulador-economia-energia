import { describe, expect, it } from 'vitest';
import { MENSAGENS } from '../mensagens';
import { validarEntradaSimulacao } from './simulacao';

const valida = { consumoKwh: 300, tarifa: 1, tipoLigacao: 'monofasico', desconto: 15 };

describe('validarEntradaSimulacao', () => {
  it('aceita uma entrada válida e devolve os dados', () => {
    expect(validarEntradaSimulacao(valida)).toEqual({ ok: true, valor: valida });
  });

  it('ignora campos extras', () => {
    const resultado = validarEntradaSimulacao({ ...valida, extra: 'x' });
    expect(resultado).toEqual({ ok: true, valor: valida });
  });

  it('incidente 18/11: números como texto são recusados apontando consumoKwh e tarifa', () => {
    const resultado = validarEntradaSimulacao({
      consumoKwh: '450',
      tarifa: '0,87',
      tipoLigacao: 'monofasico',
      desconto: 20,
    });
    expect(resultado).toEqual({
      ok: false,
      erros: { consumoKwh: MENSAGENS.consumoKwh.tipo, tarifa: MENSAGENS.tarifa.tipo },
    });
  });

  it.each(['consumoKwh', 'tarifa', 'tipoLigacao', 'desconto'])('recusa quando %s está ausente', (campo) => {
    const { [campo]: _removido, ...resto } = valida as Record<string, unknown>;
    const resultado = validarEntradaSimulacao(resto);
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(Object.keys(resultado.erros)).toEqual([campo]);
  });

  it('recusa consumo e tarifa iguais a zero ou negativos', () => {
    for (const valor of [0, -10]) {
      const resultado = validarEntradaSimulacao({ ...valida, consumoKwh: valor, tarifa: valor });
      expect(resultado).toEqual({
        ok: false,
        erros: { consumoKwh: MENSAGENS.consumoKwh.faixa, tarifa: MENSAGENS.tarifa.faixa },
      });
    }
  });

  it('aceita desconto nos limites 5 e 30', () => {
    expect(validarEntradaSimulacao({ ...valida, desconto: 5 }).ok).toBe(true);
    expect(validarEntradaSimulacao({ ...valida, desconto: 30 }).ok).toBe(true);
  });

  it('recusa desconto fora da faixa', () => {
    for (const desconto of [4.99, 30.01, 40]) {
      expect(validarEntradaSimulacao({ ...valida, desconto })).toEqual({
        ok: false,
        erros: { desconto: MENSAGENS.desconto.faixa },
      });
    }
  });

  it('recusa tipo de ligação fora da lista', () => {
    expect(validarEntradaSimulacao({ ...valida, tipoLigacao: 'quadrifasico' })).toEqual({
      ok: false,
      erros: { tipoLigacao: MENSAGENS.tipoLigacao },
    });
  });

  it('com corpo null, array ou texto, aponta todos os campos', () => {
    for (const corpo of [null, [], 'texto', undefined]) {
      const resultado = validarEntradaSimulacao(corpo);
      expect(resultado.ok).toBe(false);
      if (!resultado.ok) {
        expect(Object.keys(resultado.erros).sort()).toEqual(['consumoKwh', 'desconto', 'tarifa', 'tipoLigacao']);
      }
    }
  });
});
