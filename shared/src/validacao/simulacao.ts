import { TIPOS_LIGACAO, type EntradaSimulacao, type TipoLigacao } from '../contratos';
import { MENSAGENS } from '../mensagens';
import { lerNumeroEstrito } from './numero';
import type { ErrosDeCampo, Validacao } from './resultado';

export const DESCONTO_MINIMO = 5;
export const DESCONTO_MAXIMO = 30;

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

// Confere todos os campos e devolve todos os erros de uma vez. Campos extras são ignorados.
export function validarEntradaSimulacao(input: unknown): Validacao<EntradaSimulacao> {
  const dados = ehObjeto(input) ? input : {};
  const erros: ErrosDeCampo = {};

  const consumoKwh = lerNumeroEstrito(dados.consumoKwh);
  if (consumoKwh === null) erros.consumoKwh = MENSAGENS.consumoKwh.tipo;
  else if (consumoKwh <= 0) erros.consumoKwh = MENSAGENS.consumoKwh.faixa;

  const tarifa = lerNumeroEstrito(dados.tarifa);
  if (tarifa === null) erros.tarifa = MENSAGENS.tarifa.tipo;
  else if (tarifa <= 0) erros.tarifa = MENSAGENS.tarifa.faixa;

  const tipoLigacao = dados.tipoLigacao;
  const tipoValido = TIPOS_LIGACAO.includes(tipoLigacao as TipoLigacao);
  if (!tipoValido) erros.tipoLigacao = MENSAGENS.tipoLigacao;

  const desconto = lerNumeroEstrito(dados.desconto);
  if (desconto === null) erros.desconto = MENSAGENS.desconto.tipo;
  else if (desconto < DESCONTO_MINIMO || desconto > DESCONTO_MAXIMO) erros.desconto = MENSAGENS.desconto.faixa;

  if (Object.keys(erros).length > 0) return { ok: false, erros };

  return {
    ok: true,
    valor: {
      consumoKwh: consumoKwh as number,
      tarifa: tarifa as number,
      tipoLigacao: tipoLigacao as TipoLigacao,
      desconto: desconto as number,
    },
  };
}
