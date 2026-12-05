import type { Simulacao } from '@simulador/shared';
import { NOMES_LIGACAO, formatarDataHora, formatarNumero, formatarReais } from '../formatacao';

export function ListaSimulacoes({ simulacoes }: { simulacoes: Simulacao[] }) {
  return (
    <section aria-labelledby="titulo-lista">
      <h2 id="titulo-lista">Simulações</h2>
      {simulacoes.length === 0 ? (
        <p>Nenhuma simulação ainda.</p>
      ) : (
        <div className="tabela">
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Consumo (kWh)</th>
                <th>Tarifa</th>
                <th>Ligação</th>
                <th>Desconto</th>
                <th>Economia mensal</th>
                <th>Economia anual</th>
              </tr>
            </thead>
            <tbody>
              {simulacoes.map(({ id, criadaEm, entrada, resultado }) => (
                <tr key={id}>
                  <td>{formatarDataHora(criadaEm)}</td>
                  <td>{formatarNumero(entrada.consumoKwh)}</td>
                  <td>{formatarReais(entrada.tarifa)}</td>
                  <td>{NOMES_LIGACAO[entrada.tipoLigacao]}</td>
                  <td>{formatarNumero(entrada.desconto)}%</td>
                  <td>{formatarReais(resultado.economiaMensal)}</td>
                  <td>{formatarReais(resultado.economiaAnual)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
