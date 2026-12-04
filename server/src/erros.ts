import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { CodigoErro, ErroApi, ErrosDeCampo } from '@simulador/shared';

// Erro com resposta HTTP conhecida. Qualquer outro erro vira 500 ERRO_INTERNO.
export class ErroHttp extends Error {
  constructor(
    readonly status: number,
    readonly codigo: CodigoErro,
    mensagem: string,
    readonly campos?: ErrosDeCampo,
  ) {
    super(mensagem);
    this.name = 'ErroHttp';
  }
}

export const MENSAGENS_ERRO = {
  VALIDACAO: 'Alguns campos estão inválidos.',
  JSON_INVALIDO: 'O corpo da requisição não é um JSON válido.',
  ROTA_NAO_ENCONTRADA: 'Rota não encontrada.',
  ERRO_INTERNO: 'Erro interno no servidor. Tente novamente mais tarde.',
} as const;

function corpoErro(codigo: CodigoErro, mensagem: string, campos?: ErrosDeCampo): ErroApi {
  return { erro: campos ? { codigo, mensagem, campos } : { codigo, mensagem } };
}

// JSON malformado: o express.json() lança um SyntaxError com type 'entity.parse.failed'.
function ehJsonMalformado(erro: unknown): boolean {
  return (
    erro instanceof SyntaxError &&
    (erro as SyntaxError & { type?: unknown }).type === 'entity.parse.failed'
  );
}

export const rotaNaoEncontrada: RequestHandler = (_req, _res, next) => {
  next(new ErroHttp(404, 'ROTA_NAO_ENCONTRADA', MENSAGENS_ERRO.ROTA_NAO_ENCONTRADA));
};

// Tratador único: todo erro sai no formato ErroApi e nunca expõe stack ou detalhes internos.
export const tratarErros: ErrorRequestHandler = (erro, _req, res, next) => {
  if (res.headersSent) {
    next(erro);
    return;
  }

  if (erro instanceof ErroHttp) {
    res.status(erro.status).json(corpoErro(erro.codigo, erro.message, erro.campos));
    return;
  }

  if (ehJsonMalformado(erro)) {
    res.status(400).json(corpoErro('JSON_INVALIDO', MENSAGENS_ERRO.JSON_INVALIDO));
    return;
  }

  console.error(erro);
  res.status(500).json(corpoErro('ERRO_INTERNO', MENSAGENS_ERRO.ERRO_INTERNO));
};
