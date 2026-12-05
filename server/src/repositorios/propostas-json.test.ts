import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { abrirRepositorioPropostasJson } from './propostas-json';
import { paraProposta, type PropostaArmazenada } from './tipos';

function proposta(id: string, criadaEm = new Date().toISOString()): PropostaArmazenada {
  return {
    id,
    criadaEm,
    cliente: {
      nome: 'Maria Souza',
      telefone: '85912345678',
      email: 'maria@exemplo.com',
      documento: '52998224725',
      tipoDocumento: 'cpf',
    },
    simulacao: {
      id: null,
      entrada: { consumoKwh: 300, tarifa: 1, tipoLigacao: 'monofasico', desconto: 15 },
      resultado: { valorSemDesconto: 300, valorComDesconto: 259.5, economiaMensal: 40.5, economiaAnual: 486 },
    },
    arquivo: {
      nomeOriginal: 'conta-novembro.pdf',
      nomeArmazenado: `${id}.pdf`,
      tipo: 'application/pdf',
      tamanhoBytes: 1234,
    },
  };
}

let pasta: string;

beforeEach(async () => {
  pasta = await mkdtemp(join(tmpdir(), 'propostas-'));
});

afterEach(async () => {
  await rm(pasta, { recursive: true, force: true });
});

describe('abrirRepositorioPropostasJson', () => {
  it('começa vazio quando proposals.json não existe e cria a pasta de dados', async () => {
    const repo = await abrirRepositorioPropostasJson(join(pasta, 'data'));
    expect(await repo.listar()).toEqual([]);
  });

  it('lista da mais recente para a mais antiga e busca por id', async () => {
    const repo = await abrirRepositorioPropostasJson(pasta);
    await repo.criar(proposta('a'));
    await repo.criar(proposta('b'));
    expect((await repo.listar()).map((p) => p.id)).toEqual(['b', 'a']);
    expect((await repo.buscarPorId('a'))?.id).toBe('a');
    expect(await repo.buscarPorId('x')).toBeNull();
  });

  it('grava no formato { versao: 1, propostas } e persiste entre instâncias', async () => {
    const repo = await abrirRepositorioPropostasJson(pasta);
    const p = proposta('a');
    await repo.criar(p);

    const arquivo = JSON.parse(await readFile(join(pasta, 'proposals.json'), 'utf8'));
    expect(arquivo).toEqual({ versao: 1, propostas: [p] });

    const outra = await abrirRepositorioPropostasJson(pasta);
    expect(await outra.listar()).toEqual([p]);
  });

  it('escritas simultâneas não se perdem', async () => {
    const repo = await abrirRepositorioPropostasJson(pasta);
    const ids = Array.from({ length: 20 }, (_, i) => `p${i}`);
    await Promise.all(ids.map((id) => repo.criar(proposta(id))));

    const outra = await abrirRepositorioPropostasJson(pasta);
    const gravados = (await outra.listar()).map((p) => p.id);
    expect(gravados).toHaveLength(20);
    expect([...gravados].sort()).toEqual([...ids].sort());
  });

  it('JSON corrompido impede a abertura e o arquivo não é sobrescrito', async () => {
    const caminho = join(pasta, 'proposals.json');
    await writeFile(caminho, '{ "versao": 1, "propostas": [', 'utf8');
    await expect(abrirRepositorioPropostasJson(pasta)).rejects.toThrow(/não é um JSON válido/);
    expect(await readFile(caminho, 'utf8')).toBe('{ "versao": 1, "propostas": [');
  });

  it('JSON em outro formato impede a abertura', async () => {
    await writeFile(join(pasta, 'proposals.json'), JSON.stringify({ versao: 2, propostas: [] }), 'utf8');
    await expect(abrirRepositorioPropostasJson(pasta)).rejects.toThrow(/formato/);
  });

  it('se a gravação falhar, a lista não muda e a fila segue para as próximas', async () => {
    const dados = join(pasta, 'data');
    const repo = await abrirRepositorioPropostasJson(dados);
    await rm(dados, { recursive: true });

    await expect(repo.criar(proposta('a'))).rejects.toThrow();
    expect(await repo.listar()).toEqual([]);

    await abrirRepositorioPropostasJson(dados); // recria a pasta
    await repo.criar(proposta('b'));
    expect((await repo.listar()).map((p) => p.id)).toEqual(['b']);
  });
});

describe('paraProposta', () => {
  it('remove nomeArmazenado do arquivo', () => {
    const p = proposta('a');
    const publica = paraProposta(p);
    expect(publica.arquivo).toEqual({ nomeOriginal: 'conta-novembro.pdf', tipo: 'application/pdf', tamanhoBytes: 1234 });
    expect(JSON.stringify(publica)).not.toContain('nomeArmazenado');
  });
});
