import { ENDERECOS, usePaginaAtual, type Pagina } from './navegacao';
import { PaginaPropostas } from './paginas/PaginaPropostas';
import { PaginaSimulador } from './paginas/PaginaSimulador';

const LINKS: { pagina: Pagina; texto: string }[] = [
  { pagina: 'simulador', texto: 'Simulador' },
  { pagina: 'propostas', texto: 'Propostas' },
];

export function App() {
  const pagina = usePaginaAtual();

  return (
    <>
      <header className="topo">
        <div className="topo-barra">
          <span className="marca">simulador de economia</span>
          <nav aria-label="Páginas">
            {LINKS.map((link) => (
              <a
                key={link.pagina}
                href={ENDERECOS[link.pagina]}
                aria-current={pagina === link.pagina ? 'page' : undefined}
              >
                {link.texto}
              </a>
            ))}
          </nav>
        </div>
        <div className="topo-chamada">
          <h1>Economize na sua conta de luz</h1>
          <p>Calcule quanto dá para economizar na conta de luz e envie uma proposta com a sua conta.</p>
        </div>
      </header>
      <main className="conteudo">{pagina === 'propostas' ? <PaginaPropostas /> : <PaginaSimulador />}</main>
    </>
  );
}
