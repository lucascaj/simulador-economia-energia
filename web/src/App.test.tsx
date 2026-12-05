import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Simulacao } from '@simulador/shared';
import { App } from './App';
import { mockFetch, respostaJson } from './testes-utils';

const ANTIGA: Simulacao = {
  id: '11111111-1111-4111-8111-111111111111',
  criadaEm: '2026-12-03T12:00:00.000Z',
  entrada: { consumoKwh: 300, tarifa: 1, tipoLigacao: 'monofasico', desconto: 15 },
  resultado: { valorSemDesconto: 300, valorComDesconto: 259.5, economiaMensal: 40.5, economiaAnual: 486 },
};

const NOVA: Simulacao = {
  id: '22222222-2222-4222-8222-222222222222',
  criadaEm: '2026-12-04T12:00:00.000Z',
  entrada: { consumoKwh: 320, tarifa: 0.91, tipoLigacao: 'bifasico', desconto: 15 },
  resultado: { valorSemDesconto: 291.2, valorComDesconto: 254.35, economiaMensal: 36.86, economiaAnual: 442.32 },
};

describe('App', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    window.location.hash = '';
  });

  it('mostra o título e a lista vazia', async () => {
    mockFetch(respostaJson(200, []));
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'Economize na sua conta de luz' })).toBeInTheDocument();
    expect(await screen.findByText('Nenhuma simulação ainda.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Enviar proposta' })).not.toBeInTheDocument();
  });

  it('carrega a lista e, ao simular, mostra o resultado e põe a nova no topo', async () => {
    mockFetch(respostaJson(200, [ANTIGA]), respostaJson(201, NOVA));
    render(<App />);
    expect(await screen.findByText('R$ 486,00')).toBeInTheDocument();

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/Consumo/), '320');
    await user.type(screen.getByLabelText(/Tarifa/), '0,91');
    await user.selectOptions(screen.getByLabelText(/Tipo de ligação/), 'bifasico');
    await user.type(screen.getByLabelText(/Desconto/), '15');
    await user.click(screen.getByRole('button', { name: 'Simular' }));

    const resultado = await screen.findByRole('region', { name: 'Resultado' });
    expect(within(resultado).getByText('R$ 291,20')).toBeInTheDocument();
    expect(within(resultado).getByText('R$ 36,86')).toBeInTheDocument();
    expect(within(resultado).getByText('R$ 442,32')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Enviar proposta' })).not.toBeInTheDocument();

    // O formulário de proposta só abre pelo botão "Gerar proposta" do resultado.
    await user.click(within(resultado).getByRole('button', { name: 'Gerar proposta' }));
    expect(screen.getByRole('region', { name: 'Enviar proposta' })).toBeInTheDocument();
    expect(within(resultado).queryByRole('button', { name: 'Gerar proposta' })).not.toBeInTheDocument();

    const linhas = within(screen.getByRole('region', { name: 'Simulações' })).getAllByRole('row');
    expect(linhas).toHaveLength(3); // cabeçalho + 2
    expect(linhas[1]).toHaveTextContent('Bifásico');
    expect(linhas[2]).toHaveTextContent('Monofásico');
  });

  it('avisa quando não consegue carregar a lista', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockRejectedValue(new TypeError('offline')));
    render(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível falar com o servidor.');
  });

  it('navega entre simulador e propostas pelos links (hash)', async () => {
    mockFetch(respostaJson(200, []), respostaJson(200, []), respostaJson(200, []));
    render(<App />);
    const user = userEvent.setup();
    const nav = screen.getByRole('navigation', { name: 'Páginas' });
    expect(within(nav).getByRole('link', { name: 'Simulador' })).toHaveAttribute('aria-current', 'page');

    await user.click(within(nav).getByRole('link', { name: 'Propostas' }));
    expect(window.location.hash).toBe('#/propostas');
    expect(await screen.findByText('Nenhuma proposta ainda.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Simular' })).not.toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Propostas' })).toHaveAttribute('aria-current', 'page');

    await user.click(within(nav).getByRole('link', { name: 'Simulador' }));
    expect(await screen.findByRole('button', { name: 'Simular' })).toBeInTheDocument();
  });

  it('abre direto na página de propostas quando o endereço já tem #/propostas', async () => {
    window.location.hash = '#/propostas';
    mockFetch(respostaJson(200, []));
    render(<App />);
    expect(await screen.findByText('Nenhuma proposta ainda.')).toBeInTheDocument();
  });
});
