import { randomUUID } from 'node:crypto';
import type { EntradaSimulacao, ResultadoSimulacao, Simulacao } from '@simulador/shared';
import { calcularSimulacao } from '../calculo';

// Arredonda em centavos (ARCHITECTURE.md, seção 2). O toPrecision(12) tira o ruído de ponto
// flutuante antes de arredondar (ex.: 36.85499999999999 é 36,855 e vira 36,86).
export function arredondarCentavos(valor: number): number {
  return Math.round(Number((valor * 100).toPrecision(12))) / 100;
}

// Anual = mensal já arredondada × 12, como nos exemplos do README.
export function calcularResultado(entrada: EntradaSimulacao): ResultadoSimulacao {
  const bruto = calcularSimulacao(entrada);
  const economiaMensal = arredondarCentavos(bruto.economiaMensal);
  return {
    valorSemDesconto: arredondarCentavos(bruto.valorSemDesconto),
    valorComDesconto: arredondarCentavos(bruto.valorComDesconto),
    economiaMensal,
    economiaAnual: arredondarCentavos(economiaMensal * 12),
  };
}

export interface ServicoSimulacoes {
  criar(entrada: EntradaSimulacao): Simulacao;
  listar(): Simulacao[];
}

type Calcular = (entrada: EntradaSimulacao) => ResultadoSimulacao;

// Simulações ficam só em memória: reiniciar o servidor zera a lista (ARCHITECTURE.md, seção 5).
export function criarServicoSimulacoes(calcular: Calcular = calcularResultado): ServicoSimulacoes {
  const simulacoes: Simulacao[] = [];

  return {
    criar(entrada) {
      const resultado = calcular(entrada);
      // Segunda defesa: um resultado não finito nunca é guardado nem devolvido.
      if (!Object.values(resultado).every(Number.isFinite)) {
        throw new Error(`Resultado da simulação não é finito: ${JSON.stringify(resultado)}`);
      }
      const simulacao: Simulacao = {
        id: randomUUID(),
        criadaEm: new Date().toISOString(),
        entrada,
        resultado,
      };
      simulacoes.unshift(simulacao);
      return simulacao;
    },
    listar() {
      return [...simulacoes];
    },
  };
}
