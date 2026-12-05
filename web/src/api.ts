import type {
  DadosClienteNormalizados,
  EntradaSimulacao,
  ErroApi,
  ErrosDeCampo,
  Proposta,
  Simulacao,
} from '@simulador/shared';

// Erro devolvido pela API no formato ErroApi; campos vem preenchido nos 400 VALIDACAO.
export class ErroDaApi extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
    readonly campos?: ErrosDeCampo,
  ) {
    super(mensagem);
    this.name = 'ErroDaApi';
  }
}

const MENSAGEM_FALHA = 'Não foi possível falar com o servidor. Tente novamente.';

async function pedir<T>(caminho: string, init?: RequestInit): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(`/api${caminho}`, init);
  } catch {
    throw new ErroDaApi(0, MENSAGEM_FALHA);
  }
  const corpo: unknown = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    const erro = (corpo as ErroApi | null)?.erro;
    throw new ErroDaApi(resposta.status, erro?.mensagem ?? MENSAGEM_FALHA, erro?.campos);
  }
  return corpo as T;
}

export function criarSimulacao(entrada: EntradaSimulacao): Promise<Simulacao> {
  return pedir<Simulacao>('/simulations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entrada),
  });
}

export function listarSimulacoes(): Promise<Simulacao[]> {
  return pedir<Simulacao[]>('/simulations');
}

export interface EnvioProposta {
  cliente: Pick<DadosClienteNormalizados, 'nome' | 'telefone' | 'email' | 'documento'>;
  simulacao: Simulacao;
  arquivo: File;
}

// multipart/form-data (ARCHITECTURE.md, seção 3). Sem Content-Type manual: o navegador
// monta o cabeçalho com o boundary que separa os campos. A simulação vai como texto JSON da
// entrada; o servidor recalcula o resultado.
export function criarProposta({ cliente, simulacao, arquivo }: EnvioProposta): Promise<Proposta> {
  const corpo = new FormData();
  corpo.append('nome', cliente.nome);
  corpo.append('telefone', cliente.telefone);
  corpo.append('email', cliente.email);
  corpo.append('documento', cliente.documento);
  corpo.append('simulacao', JSON.stringify(simulacao.entrada));
  corpo.append('simulacaoId', simulacao.id);
  corpo.append('arquivo', arquivo);
  return pedir<Proposta>('/proposals', { method: 'POST', body: corpo });
}

export function listarPropostas(): Promise<Proposta[]> {
  return pedir<Proposta[]>('/proposals');
}

// O download é um link comum: o navegador baixa com o nome original (Content-Disposition do servidor).
export const enderecoArquivoProposta = (id: string) => `/api/proposals/${id}/file`;
