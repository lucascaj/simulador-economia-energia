import express, { type Express } from 'express';
import cors from 'cors';
import { rotaNaoEncontrada, tratarErros } from './erros';

// Monta o Express sem listen, para os testes usarem com supertest.
export function criarApp(): Express {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use(rotaNaoEncontrada);
  app.use(tratarErros);
  return app;
}
