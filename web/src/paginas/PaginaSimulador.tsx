import { useEffect, useState } from 'react';
import type { Simulacao } from '@simulador/shared';
import { listarSimulacoes } from '../api';
import { FormularioProposta } from '../componentes/FormularioProposta';
import { FormularioSimulacao } from '../componentes/FormularioSimulacao';
import { ListaSimulacoes } from '../componentes/ListaSimulacoes';
import { ResultadoSimulacao } from '../componentes/ResultadoSimulacao';

export function PaginaSimulador() {
  const [ultima, setUltima] = useState<Simulacao | null>(null);
  const [simulacoes, setSimulacoes] = useState<Simulacao[]>([]);
  const [erroLista, setErroLista] = useState<string | null>(null);
  // id da simulação cuja proposta foi aberta; uma simulação nova volta a mostrar só o botão.
  const [propostaAbertaPara, setPropostaAbertaPara] = useState<string | null>(null);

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
    <>
      <section aria-labelledby="titulo-simular">
        <h2 id="titulo-simular">Simule sua economia</h2>
        <FormularioSimulacao aoCriar={aoCriar} />
      </section>
      {ultima && (
        <>
          <ResultadoSimulacao
            resultado={ultima.resultado}
            aoGerarProposta={propostaAbertaPara === ultima.id ? undefined : () => setPropostaAbertaPara(ultima.id)}
          />
          {/* key: uma simulação nova começa um formulário de proposta limpo. */}
          {propostaAbertaPara === ultima.id && <FormularioProposta key={ultima.id} simulacao={ultima} />}
        </>
      )}
      {erroLista && <p role="alert">{erroLista}</p>}
      <ListaSimulacoes simulacoes={simulacoes} />
    </>
  );
}
