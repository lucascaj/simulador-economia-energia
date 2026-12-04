// Textos de erro em pt-BR, usados pela tela e pela API (mesma mensagem nos dois lados).

export const MENSAGENS = {
  consumoKwh: {
    tipo: 'Informe o consumo em kWh como número.',
    faixa: 'Informe o consumo em kWh, maior que zero.',
  },
  tarifa: {
    tipo: 'Informe a tarifa em R$/kWh como número (use ponto como separador decimal no JSON).',
    faixa: 'Informe a tarifa em R$/kWh, maior que zero.',
  },
  tipoLigacao: 'Escolha monofásico, bifásico ou trifásico.',
  desconto: {
    tipo: 'Informe o desconto como número.',
    faixa: 'O desconto deve ficar entre 5% e 30%.',
  },
} as const;
