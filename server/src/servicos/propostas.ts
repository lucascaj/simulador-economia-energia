import { randomUUID } from 'node:crypto';
import { access, mkdir, unlink, writeFile } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve } from 'node:path';
import type { EntradaSimulacao, Proposta, ResultadoSimulacao, TipoArquivo } from '@simulador/shared';
import { paraProposta, type PropostaArmazenada, type PropostaRepositorio } from '../repositorios/tipos';
import { calcularResultado } from './simulacoes';

// Dados já validados pela rota.
export interface NovaProposta {
  cliente: Proposta['cliente'];
  simulacaoId: string | null;
  entrada: EntradaSimulacao;
  arquivo: { nomeOriginal: string; tipo: TipoArquivo; conteudo: Buffer };
}

// Resultado da busca do arquivo de uma proposta, para a rota decidir entre 200 e os dois 404.
export type ArquivoDaProposta =
  | { encontrado: true; caminho: string; nomeOriginal: string; tipo: TipoArquivo }
  | { encontrado: false; motivo: 'PROPOSTA_NAO_ENCONTRADA' | 'ARQUIVO_NAO_ENCONTRADO' };

export interface ServicoPropostas {
  criar(dados: NovaProposta): Promise<Proposta>;
  listar(): Promise<Proposta[]>;
  buscarArquivo(id: string): Promise<ArquivoDaProposta>;
}

// Extensão em disco vem do tipo validado, nunca do nome enviado pelo usuário.
const EXTENSAO: Record<TipoArquivo, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'application/pdf': '.pdf',
};

type Calcular = (entrada: EntradaSimulacao) => ResultadoSimulacao;

export function criarServicoPropostas(opcoes: {
  repositorio: PropostaRepositorio;
  pastaUploads: string;
  calcular?: Calcular;
}): ServicoPropostas {
  const { repositorio, pastaUploads, calcular = calcularResultado } = opcoes;

  return {
    async criar({ cliente, simulacaoId, entrada, arquivo }) {
      // O servidor recalcula a partir da entrada; nenhum resultado vindo do cliente é usado.
      const resultado = calcular(entrada);
      if (!Object.values(resultado).every(Number.isFinite)) {
        throw new Error(`Resultado da simulação não é finito: ${JSON.stringify(resultado)}`);
      }

      const id = randomUUID();
      const nomeArmazenado = `${id}${EXTENSAO[arquivo.tipo]}`;
      const caminho = join(pastaUploads, nomeArmazenado);
      const registro: PropostaArmazenada = {
        id,
        criadaEm: new Date().toISOString(),
        cliente,
        simulacao: { id: simulacaoId, entrada, resultado },
        arquivo: {
          nomeOriginal: arquivo.nomeOriginal,
          nomeArmazenado,
          tipo: arquivo.tipo,
          tamanhoBytes: arquivo.conteudo.length,
        },
      };

      // Ordem: grava o arquivo, depois o JSON. Se o JSON falhar, apaga o arquivo para não deixar órfão.
      await mkdir(pastaUploads, { recursive: true });
      await writeFile(caminho, arquivo.conteudo);
      try {
        await repositorio.criar(registro);
      } catch (erro) {
        await unlink(caminho).catch(() => undefined);
        throw erro;
      }
      return paraProposta(registro);
    },

    async listar() {
      return (await repositorio.listar()).map(paraProposta);
    },

    // O caminho vem do registro salvo (nomeArmazenado), nunca da URL, e é conferido para ficar dentro
    // da pasta de uploads, mesmo que o JSON tenha sido editado à mão com algo como "../".
    async buscarArquivo(id) {
      const proposta = await repositorio.buscarPorId(id);
      if (!proposta) return { encontrado: false, motivo: 'PROPOSTA_NAO_ENCONTRADA' };

      const pasta = resolve(pastaUploads);
      const caminho = resolve(pasta, proposta.arquivo.nomeArmazenado);
      const relativo = relative(pasta, caminho);
      const dentroDaPasta = relativo !== '' && !relativo.startsWith('..') && !isAbsolute(relativo);
      if (!dentroDaPasta) return { encontrado: false, motivo: 'ARQUIVO_NAO_ENCONTRADO' };

      try {
        await access(caminho);
      } catch {
        return { encontrado: false, motivo: 'ARQUIVO_NAO_ENCONTRADO' };
      }
      return { encontrado: true, caminho, nomeOriginal: proposta.arquivo.nomeOriginal, tipo: proposta.arquivo.tipo };
    },
  };
}
