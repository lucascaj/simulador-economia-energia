import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { PropostaArmazenada, PropostaRepositorio } from './tipos';

// Formato de server/data/proposals.json (ARCHITECTURE.md, seção 5).
const VERSAO = 1;
interface ArquivoPropostas {
  versao: typeof VERSAO;
  propostas: PropostaArmazenada[];
}

function ehArquivoPropostas(dados: unknown): dados is ArquivoPropostas {
  return (
    typeof dados === 'object' &&
    dados !== null &&
    (dados as ArquivoPropostas).versao === VERSAO &&
    Array.isArray((dados as ArquivoPropostas).propostas)
  );
}

// Arquivo inexistente = lista vazia (é criado na primeira gravação).
// JSON corrompido ou em outro formato = erro, para o servidor não subir e não sobrescrever os dados.
async function carregar(caminho: string): Promise<PropostaArmazenada[]> {
  let texto: string;
  try {
    texto = await readFile(caminho, 'utf8');
  } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw erro;
  }

  let dados: unknown;
  try {
    dados = JSON.parse(texto);
  } catch {
    throw new Error(`${caminho} não é um JSON válido. Corrija ou mova o arquivo antes de subir o servidor.`);
  }
  if (!ehArquivoPropostas(dados)) {
    throw new Error(`${caminho} não está no formato { "versao": ${VERSAO}, "propostas": [...] }.`);
  }
  return dados.propostas;
}

// Abre o repositório: cria a pasta, lê o arquivo uma vez e mantém a lista em memória.
// Cada gravação reescreve o arquivo inteiro de forma atômica (.tmp + rename),
// e as gravações passam por uma fila para duas propostas simultâneas não se sobrescreverem.
export async function abrirRepositorioPropostasJson(pastaDados: string): Promise<PropostaRepositorio> {
  await mkdir(pastaDados, { recursive: true });
  const caminho = join(pastaDados, 'proposals.json');
  const temporario = `${caminho}.tmp`;
  let propostas = await carregar(caminho);
  let fila: Promise<unknown> = Promise.resolve();

  async function gravar(novaLista: PropostaArmazenada[]): Promise<void> {
    const conteudo: ArquivoPropostas = { versao: VERSAO, propostas: novaLista };
    await writeFile(temporario, JSON.stringify(conteudo, null, 2), 'utf8');
    await rename(temporario, caminho);
    // A memória só muda depois que o disco confirmou; se a gravação falhar, nada muda.
    propostas = novaLista;
  }

  return {
    criar(proposta) {
      const tarefa = fila.then(() => gravar([proposta, ...propostas]));
      // Uma falha rejeita só esta chamada; a fila segue para as próximas.
      fila = tarefa.catch(() => undefined);
      return tarefa;
    },
    async listar() {
      return [...propostas];
    },
    async buscarPorId(id) {
      return propostas.find((p) => p.id === id) ?? null;
    },
  };
}
