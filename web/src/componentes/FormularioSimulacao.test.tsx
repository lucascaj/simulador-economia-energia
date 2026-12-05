import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MENSAGENS, type Simulacao } from '@simulador/shared';
import { FormularioSimulacao } from './FormularioSimulacao';
import { mockFetch, respostaJson } from '../testes-utils';

const SIMULACAO: Simulacao = {
  id: '6f1c2a4e-1b2c-4d3e-8f90-123456789abc',
  criadaEm: '2026-12-04T12:00:00.000Z',
  entrada: { consumoKwh: 450, tarifa: 0.87, tipoLigacao: 'monofasico', desconto: 20 },
  resultado: { valorSemDesconto: 391.5, valorComDesconto: 320.76, economiaMensal: 70.74, economiaAnual: 848.88 },
};

async function preencher(valores: { consumo?: string; tarifa?: string; tipo?: string; desconto?: string }) {
  const user = userEvent.setup();
  if (valores.consumo) await user.type(screen.getByLabelText(/Consumo/), valores.consumo);
  if (valores.tarifa) await user.type(screen.getByLabelText(/Tarifa/), valores.tarifa);
  if (valores.tipo) await user.selectOptions(screen.getByLabelText(/Tipo de ligação/), valores.tipo);
  if (valores.desconto) await user.type(screen.getByLabelText(/Desconto/), valores.desconto);
  await user.click(screen.getByRole('button', { name: 'Simular' }));
}

describe('FormularioSimulacao', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('mostra a faixa de desconto vinda do shared', () => {
    render(<FormularioSimulacao aoCriar={() => {}} />);
    expect(screen.getByLabelText('Desconto (%, de 5 a 30)')).toBeInTheDocument();
  });

  it('com campos vazios, mostra o erro embaixo de cada campo e não envia', async () => {
    const fetch = mockFetch();
    render(<FormularioSimulacao aoCriar={() => {}} />);
    await preencher({});

    expect(screen.getByLabelText(/Consumo/)).toHaveAccessibleDescription(MENSAGENS.consumoKwh.tipo);
    expect(screen.getByLabelText(/Tarifa/)).toHaveAccessibleDescription(MENSAGENS.tarifa.tipo);
    expect(screen.getByLabelText(/Tipo de ligação/)).toHaveAccessibleDescription(MENSAGENS.tipoLigacao);
    expect(screen.getByLabelText(/Desconto/)).toHaveAccessibleDescription(MENSAGENS.desconto.tipo);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('desconto fora da faixa não é enviado', async () => {
    const fetch = mockFetch();
    render(<FormularioSimulacao aoCriar={() => {}} />);
    await preencher({ consumo: '450', tarifa: '0,87', tipo: 'monofasico', desconto: '31' });

    expect(screen.getByLabelText(/Desconto/)).toHaveAccessibleDescription(MENSAGENS.desconto.faixa);
    expect(screen.getByLabelText(/Tarifa/)).not.toHaveAttribute('aria-invalid');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('envia "0,87" como 0.87 (caso do incidente) e entrega a simulação criada', async () => {
    const fetch = mockFetch(respostaJson(201, SIMULACAO));
    const aoCriar = vi.fn();
    render(<FormularioSimulacao aoCriar={aoCriar} />);
    await preencher({ consumo: '450', tarifa: '0,87', tipo: 'monofasico', desconto: '20' });

    expect(fetch).toHaveBeenCalledOnce();
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('/api/simulations');
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({
      consumoKwh: 450,
      tarifa: 0.87,
      tipoLigacao: 'monofasico',
      desconto: 20,
    });
    expect(aoCriar).toHaveBeenCalledWith(SIMULACAO);
  });

  it('erro 400 da API aparece embaixo do campo certo', async () => {
    mockFetch(
      respostaJson(400, {
        erro: { codigo: 'VALIDACAO', mensagem: 'Alguns campos estão inválidos.', campos: { tarifa: 'Tarifa recusada.' } },
      }),
    );
    const aoCriar = vi.fn();
    render(<FormularioSimulacao aoCriar={aoCriar} />);
    await preencher({ consumo: '450', tarifa: '0,87', tipo: 'monofasico', desconto: '20' });

    expect(await screen.findByText('Tarifa recusada.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Tarifa/)).toHaveAccessibleDescription('Tarifa recusada.');
    expect(aoCriar).not.toHaveBeenCalled();
  });

  it('erro sem campos (ex.: 500) aparece como alerta geral', async () => {
    mockFetch(
      respostaJson(500, { erro: { codigo: 'ERRO_INTERNO', mensagem: 'Erro interno no servidor. Tente novamente mais tarde.' } }),
    );
    render(<FormularioSimulacao aoCriar={() => {}} />);
    await preencher({ consumo: '450', tarifa: '0,87', tipo: 'monofasico', desconto: '20' });

    expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno no servidor.');
  });
});
