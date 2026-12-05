import type { ErrorRequestHandler, NextFunction, Request, RequestHandler, Response } from 'express';
import multer from 'multer';
import { MENSAGENS, type CodigoErro, type ErroApi, type ErrosDeCampo } from '@simulador/shared';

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
  CONTENT_TYPE_INVALIDO: 'Envie a proposta como multipart/form-data.',
  ARQUIVO_MUITO_GRANDE: 'O arquivo enviado passa do limite de 10 MB.',
  TIPO_ARQUIVO_NAO_SUPORTADO: 'Tipo de arquivo não suportado. Envie JPG, PNG ou PDF.',
  PROPOSTA_NAO_ENCONTRADA: 'Proposta não encontrada.',
  ARQUIVO_NAO_ENCONTRADO: 'O arquivo desta proposta não foi encontrado.',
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

// O Express 4 não captura erro de handler async: a Promise rejeitada vai para next().
export function assincrono(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    handler(req, res, next).catch(next);
  };
}

// Limites do Multer: tamanho do arquivo vira 413; arquivo a mais, campo de arquivo com outro nome
// ou campos demais viram 400 (ARCHITECTURE.md, seção 3).
function erroDoMulter(erro: multer.MulterError): ErroHttp {
  if (erro.code === 'LIMIT_FILE_SIZE') {
    return new ErroHttp(413, 'ARQUIVO_MUITO_GRANDE', MENSAGENS_ERRO.ARQUIVO_MUITO_GRANDE, {
      arquivo: MENSAGENS.arquivo.tamanho,
    });
  }
  const arquivo = erro.code === 'LIMIT_FILE_COUNT' || erro.code === 'LIMIT_UNEXPECTED_FILE';
  return new ErroHttp(400, 'VALIDACAO', MENSAGENS_ERRO.VALIDACAO, {
    [arquivo ? 'arquivo' : (erro.field ?? 'formulario')]: arquivo ? MENSAGENS.arquivo.quantidade : MENSAGENS.formulario,
  });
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

  if (erro instanceof multer.MulterError) erro = erroDoMulter(erro);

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
