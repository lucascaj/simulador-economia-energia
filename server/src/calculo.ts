export type TipoLigacao = 'monofasico' | 'bifasico' | 'trifasico';

export interface DadosSimulacao {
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

export const DISPONIBILIDADE_KWH: Record<TipoLigacao, number> = {
  monofasico: 30,
  bifasico: 50,
  trifasico: 100,
};

export function calcularSimulacao(dados: DadosSimulacao): ResultadoSimulacao {
  const disponibilidade = DISPONIBILIDADE_KWH[dados.tipoLigacao];
  const consumoFaturado = Math.max(dados.consumoKwh, disponibilidade);

  const valorSemDesconto = consumoFaturado * dados.tarifa;
  // A disponibilidade é sempre cobrada cheia; o desconto vale só para o consumo acima dela.
  const excedente = Math.max(dados.consumoKwh - disponibilidade, 0);
  const valorComDesconto =
    disponibilidade * dados.tarifa + excedente * dados.tarifa * (1 - dados.desconto / 100);
  const economiaMensal = valorSemDesconto - valorComDesconto;

  return {
    valorSemDesconto,
    valorComDesconto,
    economiaMensal,
    economiaAnual: economiaMensal * 12,
  };
}
