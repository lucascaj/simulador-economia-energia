import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { MENSAGENS } from '@simulador/shared';
import { criarApp } from '../app';
import { criarServicoSimulacoes } from '../servicos/simulacoes';

const EXEMPLO_1 = { consumoKwh: 300, tarifa: 1.0, tipoLigacao: 'monofasico', desconto: 15 };
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('POST /simulations', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('cria a simulação do Exemplo 1 e responde 201', async () => {
    const res = await request(criarApp()).post('/simulations').send(EXEMPLO_1);
    expect(res.status).toBe(201);
    expect(res.body.id).toMatch(UUID_V4);
    expect(new Date(res.body.criadaEm).toISOString()).toBe(res.body.criadaEm);
    expect(res.body.entrada).toEqual(EXEMPLO_1);
    expect(res.body.resultado).toEqual({
      valorSemDesconto: 300,
      valorComDesconto: 259.5,
      economiaMensal: 40.5,
      economiaAnual: 486,
    });
  });

  it('arredonda em centavos e calcula o anual a partir do mensal arredondado', async () => {
    const res = await request(criarApp())
      .post('/simulations')
      .send({ consumoKwh: 320, tarifa: 0.91, tipoLigacao: 'bifasico', desconto: 15 });
    expect(res.status).toBe(201);
    // excedente 270 × 0,91 × 0,15 = 36,855 → 36,86; anual 36,86 × 12 = 442,32
    expect(res.body.resultado).toEqual({
      valorSemDesconto: 291.2,
      valorComDesconto: 254.35,
      economiaMensal: 36.86,
      economiaAnual: 442.32,
    });
  });

  it('ignora campos extras', async () => {
    const res = await request(criarApp())
      .post('/simulations')
      .send({ ...EXEMPLO_1, extra: 'x' });
    expect(res.status).toBe(201);
    expect(res.body.entrada).toEqual(EXEMPLO_1);
  });

  it('regressão do incidente de 18/11: payload com strings responde 400, não 500', async () => {
    const res = await request(criarApp())
      .post('/simulations')
      .send({ consumoKwh: '450', tarifa: '0,87', tipoLigacao: 'monofasico', desconto: 20 });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      erro: {
        codigo: 'VALIDACAO',
        mensagem: 'Alguns campos estão inválidos.',
        campos: { consumoKwh: MENSAGENS.consumoKwh.tipo, tarifa: MENSAGENS.tarifa.tipo },
      },
    });
  });

  it('corpo vazio responde 400 VALIDACAO com todos os campos', async () => {
    const res = await request(criarApp()).post('/simulations').send({});
    expect(res.status).toBe(400);
    expect(res.body.erro.codigo).toBe('VALIDACAO');
    expect(Object.keys(res.body.erro.campos).sort()).toEqual(
      ['consumoKwh', 'desconto', 'tarifa', 'tipoLigacao'],
    );
  });

  it('JSON que não é objeto responde 400 VALIDACAO', async () => {
    const res = await request(criarApp())
      .post('/simulations')
      .set('Content-Type', 'application/json')
      .send('123');
    expect(res.status).toBe(400);
    expect(res.body.erro.codigo).toBe('VALIDACAO');
  });

  it('campo ausente ou null responde 400 apontando o campo', async () => {
    const { tarifa: _t, ...semTarifa } = EXEMPLO_1;
    const res = await request(criarApp())
      .post('/simulations')
      .send({ ...semTarifa, desconto: null });
    expect(res.status).toBe(400);
    expect(res.body.erro.campos).toEqual({
      tarifa: MENSAGENS.tarifa.tipo,
      desconto: MENSAGENS.desconto.tipo,
    });
  });

  it.each([4, 31])('desconto %s fora de 5 a 30 responde 400', async (desconto) => {
    const res = await request(criarApp())
      .post('/simulations')
      .send({ ...EXEMPLO_1, desconto });
    expect(res.status).toBe(400);
    expect(res.body.erro.campos).toEqual({ desconto: MENSAGENS.desconto.faixa });
  });

  it.each([5, 30])('desconto %s (limite) é aceito', async (desconto) => {
    const res = await request(criarApp())
      .post('/simulations')
      .send({ ...EXEMPLO_1, desconto });
    expect(res.status).toBe(201);
  });

  it('tipo de ligação inválido responde 400', async () => {
    const res = await request(criarApp())
      .post('/simulations')
      .send({ ...EXEMPLO_1, tipoLigacao: 'quadrifasico' });
    expect(res.status).toBe(400);
    expect(res.body.erro.campos).toEqual({ tipoLigacao: MENSAGENS.tipoLigacao });
  });

  it('resultado não finito responde 500 ERRO_INTERNO e não é guardado', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const simulacoes = criarServicoSimulacoes(() => ({
      valorSemDesconto: NaN,
      valorComDesconto: 0,
      economiaMensal: 0,
      economiaAnual: 0,
    }));
    const app = criarApp({ simulacoes });
    const res = await request(app).post('/simulations').send(EXEMPLO_1);
    expect(res.status).toBe(500);
    expect(res.body.erro.codigo).toBe('ERRO_INTERNO');
    expect(res.text).not.toContain('NaN');
    expect(simulacoes.listar()).toEqual([]);
  });
});

describe('GET /simulations', () => {
  it('lista vazia responde 200 com []', async () => {
    const res = await request(criarApp()).get('/simulations');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('lista da mais recente para a mais antiga e não inclui as recusadas', async () => {
    const app = criarApp();
    const primeira = await request(app).post('/simulations').send(EXEMPLO_1);
    await request(app).post('/simulations').send({ ...EXEMPLO_1, tarifa: '0,87' });
    const segunda = await request(app)
      .post('/simulations')
      .send({ ...EXEMPLO_1, consumoKwh: 500 });

    const res = await request(app).get('/simulations');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([segunda.body, primeira.body]);
  });
});
