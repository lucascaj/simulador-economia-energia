import express, { type Express } from 'express';
import cors from 'cors';
import { rotaNaoEncontrada, tratarErros } from './erros';
import { rotasSimulacoes } from './rotas/simulacoes';
import { criarServicoSimulacoes, type ServicoSimulacoes } from './servicos/simulacoes';

export interface DependenciasApp {
  simulacoes?: ServicoSimulacoes;
}

// Monta o Express sem listen, para os testes usarem com supertest.
export function criarApp(deps: DependenciasApp = {}): Express {
  const simulacoes = deps.simulacoes ?? criarServicoSimulacoes();

  const app = express();
  app.use(cors());
  // strict: false para que um JSON válido que não é objeto (ex.: 123) vire 400 VALIDACAO, não JSON_INVALIDO.
  app.use(express.json({ strict: false }));

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });
  app.use('/simulations', rotasSimulacoes(simulacoes));

  app.use(rotaNaoEncontrada);
  app.use(tratarErros);
  return app;
}
