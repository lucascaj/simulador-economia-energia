import type { Proposta } from '@simulador/shared';

// Registro como fica no disco: igual à Proposta da API mais o nome do arquivo em uploads/.
// nomeArmazenado nunca sai na resposta (ARCHITECTURE.md, seção 3).
export interface PropostaArmazenada extends Omit<Proposta, 'arquivo'> {
  arquivo: Proposta['arquivo'] & { nomeArmazenado: string };
}

// As rotas e serviços só conhecem esta interface; a implementação (JSON) é injetada em criarApp.
export interface PropostaRepositorio {
  criar(proposta: PropostaArmazenada): Promise<void>;
  listar(): Promise<PropostaArmazenada[]>; // mais recente primeiro
  buscarPorId(id: string): Promise<PropostaArmazenada | null>;
}

// Converte o registro em Proposta para a API, sem o nome do arquivo em disco.
export function paraProposta(armazenada: PropostaArmazenada): Proposta {
  const { nomeArmazenado: _nomeArmazenado, ...arquivo } = armazenada.arquivo;
  return { ...armazenada, arquivo };
}
