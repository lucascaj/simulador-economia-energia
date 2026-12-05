import { useEffect, useState } from 'react';
import type { Simulacao } from '@simulador/shared';
import { listarSimulacoes } from './api';
import { FormularioSimulacao } from './componentes/FormularioSimulacao';
import { ListaSimulacoes } from './componentes/ListaSimulacoes';
import { ResultadoSimulacao } from './componentes/ResultadoSimulacao';

export function App() {
  const [ultima, setUltima] = useState<Simulacao | null>(null);
  const [simulacoes, setSimulacoes] = useState<Simulacao[]>([]);
  const [erroLista, setErroLista] = useState<string | null>(null);

  useEffect(() => {
    listarSimulacoes()
      .then(setSimulacoes)
      .catch((erro: Error) => setErroLista(erro.message));
  }, []);

  function aoCriar(simulacao: Simulacao) {
    setUltima(simulacao);
    setSimulacoes((atual) => [simulacao, ...atual]);
  }

  return (
    <main>
      <h1>Simulador de economia</h1>
      <FormularioSimulacao aoCriar={aoCriar} />
      {ultima && <ResultadoSimulacao resultado={ultima.resultado} />}
      {erroLista && <p role="alert">{erroLista}</p>}
      <ListaSimulacoes simulacoes={simulacoes} />
    </main>
  );
}
