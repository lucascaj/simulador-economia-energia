import { useEffect, useState } from 'react';

// Navegação por hash, sem react-router (ARCHITECTURE.md, seção 7): duas páginas, #/ e #/propostas.
// O hash não vai para o servidor, então o Vite serve sempre o mesmo index.html e a tela decide a página.
export type Pagina = 'simulador' | 'propostas';

export const ENDERECOS: Record<Pagina, string> = {
  simulador: '#/',
  propostas: '#/propostas',
};

export function paginaDoHash(hash: string): Pagina {
  return hash === ENDERECOS.propostas ? 'propostas' : 'simulador';
}

// Lê a página do hash atual e troca quando o hash muda (clique num link, voltar/avançar do navegador).
export function usePaginaAtual(): Pagina {
  const [pagina, setPagina] = useState(() => paginaDoHash(window.location.hash));

  useEffect(() => {
    const aoMudar = () => setPagina(paginaDoHash(window.location.hash));
    window.addEventListener('hashchange', aoMudar);
    return () => window.removeEventListener('hashchange', aoMudar);
  }, []);

  return pagina;
}
