import { Router, type Request } from 'express';
import {
  MENSAGENS,
  tipoArquivoAceito,
  validarCamposProposta,
  validarEntradaSimulacao,
  type EntradaSimulacao,
  type ErrosDeCampo,
  type TipoArquivo,
} from '@simulador/shared';
import { assincrono, ErroHttp, MENSAGENS_ERRO } from '../erros';
import type { ServicoPropostas } from '../servicos/propostas';
import { assinaturaConfere } from '../upload/assinatura';
import { nomeOriginalUtf8, receberArquivo } from '../upload/multer';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// O campo simulacao chega como texto JSON. Erros da entrada voltam como "simulacao.<campo>".
function lerSimulacao(texto: unknown, erros: ErrosDeCampo): EntradaSimulacao | null {
  let dados: unknown;
  try {
    dados = typeof texto === 'string' ? JSON.parse(texto) : undefined;
  } catch {
    dados = undefined;
  }
  if (dados === undefined) {
    erros.simulacao = MENSAGENS.simulacao;
    return null;
  }
  const validacao = validarEntradaSimulacao(dados);
  if (validacao.ok) return validacao.valor;
  for (const [campo, mensagem] of Object.entries(validacao.erros)) erros[`simulacao.${campo}`] = mensagem;
  return null;
}

// simulacaoId é opcional: ausente ou vazio vira null; se vier, precisa ser UUID.
function lerSimulacaoId(texto: unknown, erros: ErrosDeCampo): string | null {
  if (texto === undefined || texto === '') return null;
  if (typeof texto === 'string' && UUID.test(texto)) return texto.toLowerCase();
  erros.simulacaoId = MENSAGENS.simulacaoId;
  return null;
}

// Tipo aceito quando extensão, mimetype e assinatura (magic bytes) concordam.
function lerTipoArquivo(arquivo: Express.Multer.File): TipoArquivo | null {
  const tipo = tipoArquivoAceito(arquivo.originalname, arquivo.mimetype);
  return tipo !== null && assinaturaConfere(arquivo.buffer, tipo) ? tipo : null;
}

function exigirMultipart(req: Request): void {
  if (!req.is('multipart/form-data')) {
    throw new ErroHttp(415, 'CONTENT_TYPE_INVALIDO', MENSAGENS_ERRO.CONTENT_TYPE_INVALIDO);
  }
}

export function rotasPropostas(servico: ServicoPropostas): Router {
  const router = Router();

  // Precedência (ARCHITECTURE.md, seção 3): 413 > 400 > 415.
  // 413 sai do Multer antes de chegar aqui; depois, erro de texto ou arquivo ausente = 400
  // (com o erro de tipo junto, se houver); só tipo inválido = 415.
  router.post(
    '/',
    (req, _res, next) => {
      exigirMultipart(req);
      next();
    },
    receberArquivo,
    assincrono(async (req, res) => {
      const campos = validarCamposProposta(req.body ?? {});
      const erros: ErrosDeCampo = campos.ok ? {} : { ...campos.erros };
      const entrada = lerSimulacao(req.body?.simulacao, erros);
      const simulacaoId = lerSimulacaoId(req.body?.simulacaoId, erros);

      const arquivo = req.file;
      if (!arquivo) erros.arquivo = MENSAGENS.arquivo.ausente;
      const tipo = arquivo ? lerTipoArquivo(arquivo) : null;
      if (arquivo && tipo === null) erros.arquivo = MENSAGENS.arquivo.tipo;

      if (!campos.ok || entrada === null || !arquivo || Object.keys(erros).some((c) => c !== 'arquivo')) {
        throw new ErroHttp(400, 'VALIDACAO', MENSAGENS_ERRO.VALIDACAO, erros);
      }
      if (tipo === null) {
        throw new ErroHttp(415, 'TIPO_ARQUIVO_NAO_SUPORTADO', MENSAGENS_ERRO.TIPO_ARQUIVO_NAO_SUPORTADO, erros);
      }

      const proposta = await servico.criar({
        cliente: campos.valor,
        simulacaoId,
        entrada,
        arquivo: { nomeOriginal: nomeOriginalUtf8(arquivo.originalname), tipo, conteudo: arquivo.buffer },
      });
      res.status(201).json(proposta);
    }),
  );

  router.get(
    '/',
    assincrono(async (_req, res) => {
      res.json(await servico.listar());
    }),
  );

  // O id é validado aqui, antes de qualquer acesso ao repositório ou ao disco:
  // um id que não é UUID (como "../../etc") já responde 404, igual a uma proposta inexistente.
  router.get(
    '/:id/file',
    assincrono(async (req, res) => {
      const { id } = req.params;
      if (!UUID.test(id)) {
        throw new ErroHttp(404, 'PROPOSTA_NAO_ENCONTRADA', MENSAGENS_ERRO.PROPOSTA_NAO_ENCONTRADA);
      }

      const arquivo = await servico.buscarArquivo(id.toLowerCase());
      if (!arquivo.encontrado) {
        throw new ErroHttp(404, arquivo.motivo, MENSAGENS_ERRO[arquivo.motivo]);
      }

      // res.download manda os bytes com Content-Disposition: attachment e o nome original
      // (e filename* em UTF-8 quando o nome tem caracteres fora do latin1). O Content-Type é o tipo guardado na proposta.
      await new Promise<void>((resolver, rejeitar) => {
        res.download(arquivo.caminho, arquivo.nomeOriginal, { headers: { 'Content-Type': arquivo.tipo } }, (erro) =>
          erro ? rejeitar(erro) : resolver(),
        );
      });
    }),
  );

  return router;
}
