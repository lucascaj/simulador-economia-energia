import type { ResultadoSimulacao as Resultado } from '@simulador/shared';
import { formatarReais } from '../formatacao';

export function ResultadoSimulacao({ resultado }: { resultado: Resultado }) {
  return (
    <section aria-labelledby="titulo-resultado">
      <h2 id="titulo-resultado">Resultado</h2>
      <dl>
        <div>
          <dt>Conta sem desconto</dt>
          <dd>{formatarReais(resultado.valorSemDesconto)}</dd>
        </div>
        <div>
          <dt>Conta com desconto</dt>
          <dd>{formatarReais(resultado.valorComDesconto)}</dd>
        </div>
        <div>
          <dt>Economia mensal</dt>
          <dd>{formatarReais(resultado.economiaMensal)}</dd>
        </div>
        <div>
          <dt>Economia anual</dt>
          <dd>{formatarReais(resultado.economiaAnual)}</dd>
        </div>
      </dl>
    </section>
  );
}
