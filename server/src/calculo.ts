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
  const valorComDesconto = valorSemDesconto * (1 - dados.desconto / 100);
  const economiaMensal = valorSemDesconto - valorComDesconto;

  return {
    valorSemDesconto,
    valorComDesconto,
    economiaMensal,
    economiaAnual: economiaMensal * 12,
  };
}
