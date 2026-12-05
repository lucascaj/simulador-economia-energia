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
  nome: 'Informe o nome, de 2 a 120 caracteres.',
  telefone: 'Informe um telefone com DDD: 10 dígitos (fixo) ou 11 (celular).',
  email: 'Informe um e-mail válido, como nome@exemplo.com.',
  documento: 'Informe um CPF ou CNPJ válido.',
  simulacao: 'Envie os dados da simulação como JSON.',
  simulacaoId: 'O id da simulação deve ser um UUID.',
  formulario: 'O formulário tem campos demais ou grandes demais.',
  arquivo: {
    ausente: 'Envie a conta de luz em JPG, PNG ou PDF.',
    quantidade: 'Envie apenas um arquivo, no campo arquivo.',
    tipo: 'O arquivo deve ser JPG, PNG ou PDF.',
    tamanho: 'O arquivo deve ter no máximo 10 MB.',
  },
} as const;
