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
    <main>
      <h1>Simulador de economia</h1>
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
      {pagina === 'propostas' ? <PaginaPropostas /> : <PaginaSimulador />}
    </main>
  );
}
