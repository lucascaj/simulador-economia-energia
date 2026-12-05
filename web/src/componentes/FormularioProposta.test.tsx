import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LIMITE_ARQUIVO_BYTES, MENSAGENS, type Proposta, type Simulacao } from '@simulador/shared';
import { FormularioProposta } from './FormularioProposta';
import { mockFetch, respostaJson } from '../testes-utils';

const SIMULACAO: Simulacao = {
  id: '6f1c2a4e-1b2c-4d3e-8f90-123456789abc',
  criadaEm: '2026-12-04T12:00:00.000Z',
  entrada: { consumoKwh: 300, tarifa: 1, tipoLigacao: 'monofasico', desconto: 15 },
  resultado: { valorSemDesconto: 300, valorComDesconto: 259.5, economiaMensal: 40.5, economiaAnual: 486 },
};

const PROPOSTA: Proposta = {
  id: '9a8b7c6d-5e4f-4a3b-9c2d-1e0f9a8b7c6d',
  criadaEm: '2026-12-05T12:00:00.000Z',
  cliente: { nome: 'Maria Silva', telefone: '85912345678', email: 'maria@exemplo.com', documento: '52998224725', tipoDocumento: 'cpf' },
  simulacao: { id: SIMULACAO.id, entrada: SIMULACAO.entrada, resultado: SIMULACAO.resultado },
  arquivo: { nomeOriginal: 'conta.pdf', tipo: 'application/pdf', tamanhoBytes: 8 },
};

const pdf = () => new File(['%PDF-1.4'], 'conta.pdf', { type: 'application/pdf' });

// applyAccept: false deixa o teste escolher um arquivo que o accept do input filtraria.
async function preencher(valores: { nome?: string; telefone?: string; email?: string; documento?: string; arquivo?: File }) {
  const user = userEvent.setup({ applyAccept: false });
  if (valores.nome) await user.type(screen.getByLabelText('Nome'), valores.nome);
  if (valores.telefone) await user.type(screen.getByLabelText('Telefone'), valores.telefone);
  if (valores.email) await user.type(screen.getByLabelText('E-mail'), valores.email);
  if (valores.documento) await user.type(screen.getByLabelText('CPF ou CNPJ'), valores.documento);
  if (valores.arquivo) await user.upload(screen.getByLabelText(/Conta de luz/), valores.arquivo);
  await user.click(screen.getByRole('button', { name: 'Enviar proposta' }));
}

const COMPLETO = { nome: 'Maria Silva', telefone: '85912345678', email: 'Maria@Exemplo.com', documento: '52998224725' };

describe('FormularioProposta', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('aplica as máscaras de telefone e documento enquanto digita', async () => {
    render(<FormularioProposta simulacao={SIMULACAO} />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Telefone'), '85912345678');
    await user.type(screen.getByLabelText('CPF ou CNPJ'), '11222333000181');

    expect(screen.getByLabelText('Telefone')).toHaveValue('(85) 91234-5678');
    expect(screen.getByLabelText('CPF ou CNPJ')).toHaveValue('11.222.333/0001-81');
  });

  it('o input de arquivo aceita só as extensões do shared', () => {
    render(<FormularioProposta simulacao={SIMULACAO} />);
    expect(screen.getByLabelText(/Conta de luz/)).toHaveAttribute('accept', '.jpg,.jpeg,.png,.pdf');
  });

  it('com tudo vazio, mostra o erro embaixo de cada campo e não envia', async () => {
    const fetch = mockFetch();
    render(<FormularioProposta simulacao={SIMULACAO} />);
    await preencher({});

    expect(screen.getByLabelText('Nome')).toHaveAccessibleDescription(MENSAGENS.nome);
    expect(screen.getByLabelText('Telefone')).toHaveAccessibleDescription(MENSAGENS.telefone);
    expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription(MENSAGENS.email);
    expect(screen.getByLabelText('CPF ou CNPJ')).toHaveAccessibleDescription(MENSAGENS.documento);
    expect(screen.getByLabelText(/Conta de luz/)).toHaveAccessibleDescription(MENSAGENS.arquivo.ausente);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('CPF com dígito verificador errado não é enviado', async () => {
    const fetch = mockFetch();
    render(<FormularioProposta simulacao={SIMULACAO} />);
    await preencher({ ...COMPLETO, documento: '52998224724', arquivo: pdf() });

    expect(screen.getByLabelText('CPF ou CNPJ')).toHaveAccessibleDescription(MENSAGENS.documento);
    expect(screen.getByLabelText('Nome')).not.toHaveAttribute('aria-invalid');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('arquivo de tipo errado ou acima de 10 MB não é enviado', async () => {
    const fetch = mockFetch();
    const { unmount } = render(<FormularioProposta simulacao={SIMULACAO} />);
    await preencher({ ...COMPLETO, arquivo: new File(['oi'], 'conta.txt', { type: 'text/plain' }) });
    expect(screen.getByLabelText(/Conta de luz/)).toHaveAccessibleDescription(MENSAGENS.arquivo.tipo);
    unmount();

    // Tamanho falso, para não criar 10 MB na memória do teste.
    const grande = pdf();
    Object.defineProperty(grande, 'size', { value: LIMITE_ARQUIVO_BYTES + 1 });
    render(<FormularioProposta simulacao={SIMULACAO} />);
    await preencher({ ...COMPLETO, arquivo: grande });
    expect(screen.getByLabelText(/Conta de luz/)).toHaveAccessibleDescription(MENSAGENS.arquivo.tamanho);
    expect(fetch).not.toHaveBeenCalled();
  });

  it('envia multipart com os dados normalizados e a entrada da simulação', async () => {
    const fetch = mockFetch(respostaJson(201, PROPOSTA));
    const aoEnviar = vi.fn();
    render(<FormularioProposta simulacao={SIMULACAO} aoEnviar={aoEnviar} />);
    const arquivo = pdf();
    await preencher({ ...COMPLETO, arquivo });

    expect(fetch).toHaveBeenCalledOnce();
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('/api/proposals');
    expect(init?.method).toBe('POST');
    expect(init?.headers).toBeUndefined(); // o navegador põe multipart/form-data com o boundary
    const corpo = init?.body as FormData;
    expect(corpo.get('nome')).toBe('Maria Silva');
    expect(corpo.get('telefone')).toBe('85912345678');
    expect(corpo.get('email')).toBe('maria@exemplo.com');
    expect(corpo.get('documento')).toBe('52998224725');
    expect(JSON.parse(String(corpo.get('simulacao')))).toEqual(SIMULACAO.entrada);
    expect(corpo.get('simulacaoId')).toBe(SIMULACAO.id);
    expect((corpo.get('arquivo') as File).name).toBe('conta.pdf');

    expect(await screen.findByRole('status')).toHaveTextContent('Proposta enviada para Maria Silva.');
    expect(aoEnviar).toHaveBeenCalledWith(PROPOSTA);
    expect(screen.getByLabelText('Nome')).toHaveValue('');
  });

  it('erro do servidor aparece no campo certo; erro da simulação vira alerta geral', async () => {
    mockFetch(
      respostaJson(415, {
        erro: {
          codigo: 'TIPO_ARQUIVO_NAO_SUPORTADO',
          mensagem: 'Tipo de arquivo não suportado.',
          campos: { arquivo: MENSAGENS.arquivo.tipo, 'simulacao.tarifa': MENSAGENS.tarifa.faixa },
        },
      }),
    );
    render(<FormularioProposta simulacao={SIMULACAO} />);
    await preencher({ ...COMPLETO, arquivo: pdf() });

    expect(await screen.findByRole('alert')).toHaveTextContent(MENSAGENS.tarifa.faixa);
    expect(screen.getByLabelText(/Conta de luz/)).toHaveAccessibleDescription(MENSAGENS.arquivo.tipo);
  });

  it('erro sem campos (ex.: 500) aparece como alerta geral', async () => {
    mockFetch(respostaJson(500, { erro: { codigo: 'ERRO_INTERNO', mensagem: 'Erro interno no servidor.' } }));
    render(<FormularioProposta simulacao={SIMULACAO} />);
    await preencher({ ...COMPLETO, arquivo: pdf() });

    expect(await screen.findByRole('alert')).toHaveTextContent('Erro interno no servidor.');
  });
});
