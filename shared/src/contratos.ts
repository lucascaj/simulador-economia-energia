// Tipos dos contratos da API, usados pelo server e pelo web (ver ARCHITECTURE.md, seção 3).

export const TIPOS_LIGACAO = ['monofasico', 'bifasico', 'trifasico'] as const;
export type TipoLigacao = (typeof TIPOS_LIGACAO)[number];

export interface EntradaSimulacao {
  consumoKwh: number;
  tarifa: number;
  tipoLigacao: TipoLigacao;
  desconto: number;
}

export interface ResultadoSimulacao {
  valorSemDesconto: number;
  valorComDesconto: number;
  economiaMensal: number;
  economiaAnual: number;
}

export interface Simulacao {
  id: string;
  criadaEm: string;
  entrada: EntradaSimulacao;
  resultado: ResultadoSimulacao;
}

export interface Proposta {
  id: string;
  criadaEm: string;
  cliente: {
    nome: string;
    telefone: string;
    email: string;
    documento: string;
    tipoDocumento: 'cpf' | 'cnpj';
  };
  simulacao: {
    id: string | null;
    entrada: EntradaSimulacao;
    resultado: ResultadoSimulacao;
  };
  arquivo: {
    nomeOriginal: string;
    tipo: 'image/jpeg' | 'image/png' | 'application/pdf';
    tamanhoBytes: number;
  };
}

export type CodigoErro =
  | 'VALIDACAO'
  | 'JSON_INVALIDO'
  | 'CONTENT_TYPE_INVALIDO'
  | 'ARQUIVO_MUITO_GRANDE'
  | 'TIPO_ARQUIVO_NAO_SUPORTADO'
  | 'PROPOSTA_NAO_ENCONTRADA'
  | 'ARQUIVO_NAO_ENCONTRADO'
  | 'ROTA_NAO_ENCONTRADA'
  | 'ERRO_INTERNO';

export interface ErroApi {
  erro: {
    codigo: CodigoErro;
    mensagem: string;
    campos?: Record<string, string>;
  };
}
