import { useEffect, useState } from 'react';
import { mascararDocumento, mascararTelefone, type Proposta } from '@simulador/shared';
import { enderecoArquivoProposta, listarPropostas } from '../api';
import { formatarDataHora, formatarReais } from '../formatacao';

// Lista de propostas (GET /proposals, já da mais recente para a mais antiga).
// Telefone e documento chegam só com dígitos; a máscara é aplicada aqui, na exibição.
export function PaginaPropostas() {
  const [propostas, setPropostas] = useState<Proposta[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    listarPropostas()
      .then(setPropostas)
      .catch((e: Error) => setErro(e.message));
  }, []);

  return (
    <section aria-labelledby="titulo-propostas">
      <h2 id="titulo-propostas">Propostas</h2>
      {erro && <p role="alert">{erro}</p>}
      {!erro && propostas === null && <p>Carregando...</p>}
      {propostas?.length === 0 && <p>Nenhuma proposta ainda.</p>}
      {propostas && propostas.length > 0 && (
        <div className="tabela">
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Nome</th>
                <th>Telefone</th>
                <th>E-mail</th>
                <th>CPF/CNPJ</th>
                <th>Economia mensal</th>
                <th>Economia anual</th>
                <th>Conta de luz</th>
              </tr>
            </thead>
            <tbody>
              {propostas.map(({ id, criadaEm, cliente, simulacao, arquivo }) => (
                <tr key={id}>
                  <td>{formatarDataHora(criadaEm)}</td>
                  <td>{cliente.nome}</td>
                  <td>{mascararTelefone(cliente.telefone)}</td>
                  <td>{cliente.email}</td>
                  <td>{mascararDocumento(cliente.documento)}</td>
                  <td>{formatarReais(simulacao.resultado.economiaMensal)}</td>
                  <td>{formatarReais(simulacao.resultado.economiaAnual)}</td>
                  <td>
                    <a href={enderecoArquivoProposta(id)} download={arquivo.nomeOriginal}>
                      {arquivo.nomeOriginal}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
