import type { TipoLigacao } from '@simulador/shared';

// O servidor devolve números; a tela formata (ARCHITECTURE.md, seção 1).
const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const numero = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 4 });
const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export const formatarReais = (valor: number) => reais.format(valor);
export const formatarNumero = (valor: number) => numero.format(valor);
export const formatarDataHora = (iso: string) => dataHora.format(new Date(iso));

export const NOMES_LIGACAO: Record<TipoLigacao, string> = {
  monofasico: 'Monofásico',
  bifasico: 'Bifásico',
  trifasico: 'Trifásico',
};
