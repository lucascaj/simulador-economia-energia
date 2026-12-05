import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import type { Proposta } from '@simulador/shared';
import { PaginaPropostas } from './PaginaPropostas';
import { mockFetch, respostaJson } from '../testes-utils';

const PROPOSTA: Proposta = {
  id: '9a8b7c6d-5e4f-4a3b-9c2d-1e0f9a8b7c6d',
  criadaEm: '2026-12-05T12:00:00.000Z',
  cliente: { nome: 'Maria Silva', telefone: '85912345678', email: 'maria@exemplo.com', documento: '52998224725', tipoDocumento: 'cpf' },
  simulacao: {
    id: null,
    entrada: { consumoKwh: 300, tarifa: 1, tipoLigacao: 'monofasico', desconto: 15 },
    resultado: { valorSemDesconto: 300, valorComDesconto: 259.5, economiaMensal: 40.5, economiaAnual: 486 },
  },
  arquivo: { nomeOriginal: 'conta-março.pdf', tipo: 'application/pdf', tamanhoBytes: 1234 },
};

describe('PaginaPropostas', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('mostra aviso quando não há propostas', async () => {
    const fetch = mockFetch(respostaJson(200, []));
    render(<PaginaPropostas />);
    expect(await screen.findByText('Nenhuma proposta ainda.')).toBeInTheDocument();
    expect(fetch.mock.calls[0][0]).toBe('/api/proposals');
  });

  it('lista as propostas com máscaras, a simulação de origem, valores formatados e link de download', async () => {
    mockFetch(respostaJson(200, [PROPOSTA]));
    render(<PaginaPropostas />);

    const linha = (await screen.findAllByRole('row'))[1];
    expect(linha).toHaveTextContent('Maria Silva');
    expect(linha).toHaveTextContent('(85) 91234-5678');
    expect(linha).toHaveTextContent('529.982.247-25');
    expect(linha).toHaveTextContent('maria@exemplo.com');
    expect(linha).toHaveTextContent('300 kWh, Monofásico, 15% de desconto');
    expect(linha).toHaveTextContent('R$ 300,00');
    expect(linha).toHaveTextContent('R$ 259,50');
    expect(linha).toHaveTextContent('R$ 40,50');
    expect(linha).toHaveTextContent('R$ 486,00');

    const link = within(linha).getByRole('link', { name: 'conta-março.pdf' });
    expect(link).toHaveAttribute('href', `/api/proposals/${PROPOSTA.id}/file`);
  });

  it('avisa quando não consegue carregar a lista', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockRejectedValue(new TypeError('offline')));
    render(<PaginaPropostas />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível falar com o servidor.');
  });
});
