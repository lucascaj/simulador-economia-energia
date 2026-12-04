import { Router } from 'express';
import { validarEntradaSimulacao } from '@simulador/shared';
import { ErroHttp, MENSAGENS_ERRO } from '../erros';
import type { ServicoSimulacoes } from '../servicos/simulacoes';

export function rotasSimulacoes(servico: ServicoSimulacoes): Router {
  const router = Router();

  router.post('/', (req, res) => {
    const validacao = validarEntradaSimulacao(req.body);
    if (!validacao.ok) {
      throw new ErroHttp(400, 'VALIDACAO', MENSAGENS_ERRO.VALIDACAO, validacao.erros);
    }
    res.status(201).json(servico.criar(validacao.valor));
  });

  router.get('/', (_req, res) => {
    res.json(servico.listar());
  });

  return router;
}
