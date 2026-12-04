import { afterEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import { criarApp } from './app';
import { ErroHttp, MENSAGENS_ERRO, rotaNaoEncontrada, tratarErros } from './erros';

// App mínimo com o mesmo 404 e tratador, para simular rotas que lançam erros.
function appQueLanca(erro: unknown) {
  const app = express();
  app.get('/falha', () => {
    throw erro;
  });
  app.use(rotaNaoEncontrada);
  app.use(tratarErros);
  return app;
}

describe('app', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('GET /health responde 200', async () => {
    const res = await request(criarApp()).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('rota inexistente responde 404 ROTA_NAO_ENCONTRADA', async () => {
    const res = await request(criarApp()).get('/nao-existe');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      erro: { codigo: 'ROTA_NAO_ENCONTRADA', mensagem: MENSAGENS_ERRO.ROTA_NAO_ENCONTRADA },
    });
  });

  it('JSON malformado responde 400 JSON_INVALIDO', async () => {
    const res = await request(criarApp())
      .post('/simulations')
      .set('Content-Type', 'application/json')
      .send('{"tarifa": 0,87');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      erro: { codigo: 'JSON_INVALIDO', mensagem: MENSAGENS_ERRO.JSON_INVALIDO },
    });
  });

  it('ErroHttp vira resposta com status, código, mensagem e campos', async () => {
    const app = appQueLanca(
      new ErroHttp(400, 'VALIDACAO', 'Alguns campos estão inválidos.', { tarifa: 'Inválida.' }),
    );
    const res = await request(app).get('/falha');
    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      erro: {
        codigo: 'VALIDACAO',
        mensagem: 'Alguns campos estão inválidos.',
        campos: { tarifa: 'Inválida.' },
      },
    });
  });

  it('ErroHttp sem campos não inclui a chave campos', async () => {
    const app = appQueLanca(
      new ErroHttp(404, 'PROPOSTA_NAO_ENCONTRADA', 'Proposta não encontrada.'),
    );
    const res = await request(app).get('/falha');
    expect(res.status).toBe(404);
    expect(res.body.erro).not.toHaveProperty('campos');
  });

  it('erro sem código vira 500 ERRO_INTERNO sem expor detalhes', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const app = appQueLanca(new Error('segredo: /etc/senha na linha 42'));
    const res = await request(app).get('/falha');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      erro: { codigo: 'ERRO_INTERNO', mensagem: MENSAGENS_ERRO.ERRO_INTERNO },
    });
    expect(res.text).not.toContain('segredo');
    expect(res.text).not.toContain('at ');
  });
});
