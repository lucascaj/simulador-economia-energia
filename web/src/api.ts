import type { EntradaSimulacao, ErroApi, ErrosDeCampo, Simulacao } from '@simulador/shared';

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
