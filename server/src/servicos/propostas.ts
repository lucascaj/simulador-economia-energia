import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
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

export interface ServicoPropostas {
  criar(dados: NovaProposta): Promise<Proposta>;
  listar(): Promise<Proposta[]>;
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
  };
}
