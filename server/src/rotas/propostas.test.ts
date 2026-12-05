import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { LIMITE_ARQUIVO_BYTES, MENSAGENS } from '@simulador/shared';
import { criarApp } from '../app';
import { abrirRepositorioPropostasJson } from '../repositorios/propostas-json';
import type { PropostaRepositorio } from '../repositorios/tipos';
import { criarServicoPropostas } from '../servicos/propostas';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const EXEMPLO_1 = { consumoKwh: 300, tarifa: 1, tipoLigacao: 'monofasico', desconto: 15 };
const PDF = Buffer.from('%PDF-1.7\nconteudo');
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const CAMPOS = {
  nome: 'Maria Souza',
  telefone: '(85) 91234-5678',
  email: 'Maria@Exemplo.com',
  documento: '529.982.247-25',
  simulacao: JSON.stringify(EXEMPLO_1),
};

let pasta: string;
let pastaDados: string;
let pastaUploads: string;
let repositorio: PropostaRepositorio;

async function montarApp() {
  return criarApp({ propostas: criarServicoPropostas({ repositorio, pastaUploads }) });
}

// Monta o multipart com os campos de texto e, se houver, o arquivo.
function enviar(
  app: Awaited<ReturnType<typeof montarApp>>,
  campos: Record<string, string> = CAMPOS,
  arquivo: { conteudo: Buffer; nome: string; tipo: string } | null = {
    conteudo: PDF,
    nome: 'conta-novembro.pdf',
    tipo: 'application/pdf',
  },
) {
  const req = request(app).post('/proposals');
  for (const [nome, valor] of Object.entries(campos)) req.field(nome, valor);
  if (arquivo) req.attach('arquivo', arquivo.conteudo, { filename: arquivo.nome, contentType: arquivo.tipo });
  return req;
}

beforeEach(async () => {
  pasta = await mkdtemp(join(tmpdir(), 'rotas-propostas-'));
  pastaDados = join(pasta, 'data');
  pastaUploads = join(pasta, 'uploads');
  repositorio = await abrirRepositorioPropostasJson(pastaDados);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(pasta, { recursive: true, force: true });
});

describe('POST /proposals', () => {
  it('cria a proposta, recalcula a simulação e responde 201 sem expor o caminho do arquivo', async () => {
    const res = await enviar(await montarApp());

    expect(res.status).toBe(201);
    expect(res.body.id).toMatch(UUID_V4);
    expect(new Date(res.body.criadaEm).toISOString()).toBe(res.body.criadaEm);
    expect(res.body.cliente).toEqual({
      nome: 'Maria Souza',
      telefone: '85912345678',
      email: 'maria@exemplo.com',
      documento: '52998224725',
      tipoDocumento: 'cpf',
    });
    expect(res.body.simulacao).toEqual({
      id: null,
      entrada: EXEMPLO_1,
      resultado: { valorSemDesconto: 300, valorComDesconto: 259.5, economiaMensal: 40.5, economiaAnual: 486 },
    });
    expect(res.body.arquivo).toEqual({ nomeOriginal: 'conta-novembro.pdf', tipo: 'application/pdf', tamanhoBytes: PDF.length });
    expect(JSON.stringify(res.body)).not.toMatch(/nomeArmazenado|uploads/);
  });

  it('grava o arquivo como uploads/<id>.<ext> e o registro em data/proposals.json', async () => {
    const res = await enviar(await montarApp());

    expect(await readdir(pastaUploads)).toEqual([`${res.body.id}.pdf`]);
    expect(await readFile(join(pastaUploads, `${res.body.id}.pdf`))).toEqual(PDF);
    const json = JSON.parse(await readFile(join(pastaDados, 'proposals.json'), 'utf8'));
    expect(json.propostas[0].arquivo.nomeArmazenado).toBe(`${res.body.id}.pdf`);
  });

  it('ignora um resultado enviado pelo cliente e guarda o simulacaoId', async () => {
    const simulacaoId = '6f1c0a52-3b2d-4e8f-9a1b-2c3d4e5f6a7b';
    const res = await enviar(await montarApp(), {
      ...CAMPOS,
      simulacao: JSON.stringify({ ...EXEMPLO_1, resultado: { economiaMensal: 99999 } }),
      simulacaoId,
    });
    expect(res.status).toBe(201);
    expect(res.body.simulacao.id).toBe(simulacaoId);
    expect(res.body.simulacao.entrada).toEqual(EXEMPLO_1);
    expect(res.body.simulacao.resultado.economiaMensal).toBe(40.5);
  });

  it('mantém o nome original com acentos', async () => {
    const res = await enviar(await montarApp(), CAMPOS, { conteudo: PNG, nome: 'conta-março.png', tipo: 'image/png' });
    expect(res.status).toBe(201);
    expect(res.body.arquivo.nomeOriginal).toBe('conta-março.png');
  });

  it('400 VALIDACAO com todos os campos inválidos de uma vez, sem tocar o disco', async () => {
    const res = await enviar(
      await montarApp(),
      { nome: 'M', telefone: '123', email: 'x', documento: '111.111.111-11', simulacao: '{' },
      null,
    );
    expect(res.status).toBe(400);
    expect(res.body.erro).toEqual({
      codigo: 'VALIDACAO',
      mensagem: 'Alguns campos estão inválidos.',
      campos: {
        nome: MENSAGENS.nome,
        telefone: MENSAGENS.telefone,
        email: MENSAGENS.email,
        documento: MENSAGENS.documento,
        simulacao: MENSAGENS.simulacao,
        arquivo: MENSAGENS.arquivo.ausente,
      },
    });
    await expect(readdir(pastaUploads)).rejects.toThrow();
  });

  it('incidente 18/11: tarifa "0,87" na simulação vira 400 com simulacao.tarifa', async () => {
    const res = await enviar(await montarApp(), {
      ...CAMPOS,
      simulacao: JSON.stringify({ consumoKwh: 450, tarifa: '0,87', tipoLigacao: 'monofasico', desconto: 20 }),
    });
    expect(res.status).toBe(400);
    expect(res.body.erro.campos).toEqual({ 'simulacao.tarifa': MENSAGENS.tarifa.tipo });
  });

  it('400 quando simulacaoId não é UUID', async () => {
    const res = await enviar(await montarApp(), { ...CAMPOS, simulacaoId: '../../etc' });
    expect(res.status).toBe(400);
    expect(res.body.erro.campos).toEqual({ simulacaoId: MENSAGENS.simulacaoId });
  });

  it('400 quando falta o arquivo', async () => {
    const res = await enviar(await montarApp(), CAMPOS, null);
    expect(res.status).toBe(400);
    expect(res.body.erro.campos).toEqual({ arquivo: MENSAGENS.arquivo.ausente });
  });

  it('400 com mais de um arquivo ou arquivo em outro campo', async () => {
    const app = await montarApp();
    const doisArquivos = await enviar(app).attach('arquivo', PDF, { filename: 'b.pdf', contentType: 'application/pdf' });
    expect(doisArquivos.status).toBe(400);
    expect(doisArquivos.body.erro.campos).toEqual({ arquivo: MENSAGENS.arquivo.quantidade });

    const outroCampo = await enviar(app, CAMPOS, null).attach('documento_anexo', PDF, {
      filename: 'a.pdf',
      contentType: 'application/pdf',
    });
    expect(outroCampo.status).toBe(400);
    expect(outroCampo.body.erro.campos).toEqual({ arquivo: MENSAGENS.arquivo.quantidade });
  });

  it('413 ARQUIVO_MUITO_GRANDE acima de 10 MB', async () => {
    const grande = Buffer.alloc(LIMITE_ARQUIVO_BYTES + 1);
    PDF.copy(grande);
    const res = await enviar(await montarApp(), CAMPOS, { conteudo: grande, nome: 'grande.pdf', tipo: 'application/pdf' });
    expect(res.status).toBe(413);
    expect(res.body.erro).toEqual({
      codigo: 'ARQUIVO_MUITO_GRANDE',
      mensagem: 'O arquivo enviado passa do limite de 10 MB.',
      campos: { arquivo: MENSAGENS.arquivo.tamanho },
    });
  });

  it('413 tem precedência sobre campos inválidos', async () => {
    const grande = Buffer.alloc(LIMITE_ARQUIVO_BYTES + 1);
    const res = await enviar(await montarApp(), { nome: 'M' }, { conteudo: grande, nome: 'g.pdf', tipo: 'application/pdf' });
    expect(res.status).toBe(413);
  });

  it('aceita arquivo com exatamente 10 MB', async () => {
    const limite = Buffer.alloc(LIMITE_ARQUIVO_BYTES);
    PDF.copy(limite);
    const res = await enviar(await montarApp(), CAMPOS, { conteudo: limite, nome: 'limite.pdf', tipo: 'application/pdf' });
    expect(res.status).toBe(201);
  });

  it.each([
    ['extensão fora da lista', { conteudo: PDF, nome: 'conta.gif', tipo: 'image/gif' }],
    ['extensão e mimetype que não combinam', { conteudo: PDF, nome: 'conta.pdf', tipo: 'image/png' }],
    ['conteúdo que não é do tipo declarado', { conteudo: Buffer.from('MZ executável'), nome: 'conta.pdf', tipo: 'application/pdf' }],
  ])('415 TIPO_ARQUIVO_NAO_SUPORTADO: %s', async (_caso, arquivo) => {
    const res = await enviar(await montarApp(), CAMPOS, arquivo);
    expect(res.status).toBe(415);
    expect(res.body.erro).toEqual({
      codigo: 'TIPO_ARQUIVO_NAO_SUPORTADO',
      mensagem: 'Tipo de arquivo não suportado. Envie JPG, PNG ou PDF.',
      campos: { arquivo: MENSAGENS.arquivo.tipo },
    });
  });

  it('com erro de texto e de tipo ao mesmo tempo, responde 400 com os dois', async () => {
    const res = await enviar(await montarApp(), { ...CAMPOS, email: 'x' }, { conteudo: PDF, nome: 'a.gif', tipo: 'image/gif' });
    expect(res.status).toBe(400);
    expect(res.body.erro.campos).toEqual({ email: MENSAGENS.email, arquivo: MENSAGENS.arquivo.tipo });
  });

  it('415 CONTENT_TYPE_INVALIDO quando não é multipart', async () => {
    const res = await request(await montarApp()).post('/proposals').send({ ...CAMPOS });
    expect(res.status).toBe(415);
    expect(res.body.erro.codigo).toBe('CONTENT_TYPE_INVALIDO');
  });

  it('se gravar o JSON falhar, apaga o arquivo e responde 500', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(repositorio, 'criar').mockRejectedValue(new Error('disco cheio'));

    const res = await enviar(await montarApp());
    expect(res.status).toBe(500);
    expect(res.body.erro.codigo).toBe('ERRO_INTERNO');
    expect(JSON.stringify(res.body)).not.toContain('disco cheio');
    expect(await readdir(pastaUploads)).toEqual([]);
  });
});

describe('GET /proposals', () => {
  it('lista vazia é []', async () => {
    const res = await request(await montarApp()).get('/proposals');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('lista da mais recente para a mais antiga, sem nomeArmazenado', async () => {
    const app = await montarApp();
    const primeira = await enviar(app, { ...CAMPOS, nome: 'Primeira' });
    const segunda = await enviar(app, { ...CAMPOS, nome: 'Segunda' });

    const res = await request(app).get('/proposals');
    expect(res.status).toBe(200);
    expect(res.body.map((p: { id: string }) => p.id)).toEqual([segunda.body.id, primeira.body.id]);
    expect(res.body[0]).toEqual(segunda.body);
    expect(JSON.stringify(res.body)).not.toContain('nomeArmazenado');
  });

  it('as propostas continuam lá depois de reabrir o repositório (reinício do servidor)', async () => {
    const criada = await enviar(await montarApp());
    repositorio = await abrirRepositorioPropostasJson(pastaDados);
    const res = await request(await montarApp()).get('/proposals');
    expect(res.body).toEqual([criada.body]);
  });
});

describe('GET /proposals/:id/file', () => {
  it('200 com os bytes, o Content-Type original e o nome original no Content-Disposition', async () => {
    const app = await montarApp();
    const criada = await enviar(app, CAMPOS, { conteudo: PNG, nome: 'conta-março.png', tipo: 'image/png' });

    const res = await request(app).get(`/proposals/${criada.body.id}/file`).buffer(true).parse((r, cb) => {
      const partes: Buffer[] = [];
      r.on('data', (p: Buffer) => partes.push(p));
      r.on('end', () => cb(null, Buffer.concat(partes)));
    });
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/^image\/png/);
    // "ç" cabe em latin1, então o Express manda só filename="..." (sem filename*), como manda a RFC 6266.
    expect(res.headers['content-disposition']).toBe('attachment; filename="conta-março.png"');
    expect(res.body).toEqual(PNG);
  });

  it.each(['nao-e-uuid', '..%2F..%2Fpackage.json', '6f1c0a52-3b2d-4e8f-9a1b'])(
    '404 PROPOSTA_NAO_ENCONTRADA quando o id não é UUID (%s)',
    async (id) => {
      const res = await request(await montarApp()).get(`/proposals/${id}/file`);
      expect(res.status).toBe(404);
      expect(res.body.erro).toEqual({ codigo: 'PROPOSTA_NAO_ENCONTRADA', mensagem: 'Proposta não encontrada.' });
    },
  );

  it('404 PROPOSTA_NAO_ENCONTRADA quando o UUID não existe', async () => {
    const res = await request(await montarApp()).get('/proposals/6f1c0a52-3b2d-4e8f-9a1b-2c3d4e5f6a7b/file');
    expect(res.status).toBe(404);
    expect(res.body.erro.codigo).toBe('PROPOSTA_NAO_ENCONTRADA');
  });

  it('404 ARQUIVO_NAO_ENCONTRADO quando a proposta existe mas o arquivo sumiu do disco', async () => {
    const app = await montarApp();
    const criada = await enviar(app);
    await rm(join(pastaUploads, `${criada.body.id}.pdf`));

    const res = await request(app).get(`/proposals/${criada.body.id}/file`);
    expect(res.status).toBe(404);
    expect(res.body.erro).toEqual({
      codigo: 'ARQUIVO_NAO_ENCONTRADO',
      mensagem: 'O arquivo desta proposta não foi encontrado.',
    });
  });

  it('não sai da pasta de uploads mesmo se o registro salvo apontar para fora', async () => {
    const app = await montarApp();
    const criada = await enviar(app);
    const registro = (await repositorio.buscarPorId(criada.body.id))!;
    vi.spyOn(repositorio, 'buscarPorId').mockResolvedValue({
      ...registro,
      arquivo: { ...registro.arquivo, nomeArmazenado: '../data/proposals.json' },
    });

    const res = await request(app).get(`/proposals/${criada.body.id}/file`);
    expect(res.status).toBe(404);
    expect(res.body.erro.codigo).toBe('ARQUIVO_NAO_ENCONTRADO');
  });
});
