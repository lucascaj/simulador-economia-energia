import { describe, expect, it } from 'vitest';
import { MENSAGENS } from '../mensagens';
import { validarCamposProposta } from './proposta';

const valida = {
  nome: '  Maria Souza ',
  telefone: '(85) 91234-5678',
  email: ' Maria@Exemplo.com ',
  documento: '529.982.247-25',
};

describe('validarCamposProposta', () => {
  it('aceita e normaliza: trim, e-mail minúsculo, telefone e documento só com dígitos', () => {
    expect(validarCamposProposta(valida)).toEqual({
      ok: true,
      valor: {
        nome: 'Maria Souza',
        telefone: '85912345678',
        email: 'maria@exemplo.com',
        documento: '52998224725',
        tipoDocumento: 'cpf',
      },
    });
  });

  it('identifica CNPJ', () => {
    const resultado = validarCamposProposta({ ...valida, documento: '11.222.333/0001-81' });
    expect(resultado.ok && resultado.valor).toMatchObject({ documento: '11222333000181', tipoDocumento: 'cnpj' });
  });

  it('com campos vazios ou ausentes, devolve todos os erros de uma vez', () => {
    expect(validarCamposProposta({})).toEqual({
      ok: false,
      erros: {
        nome: MENSAGENS.nome,
        telefone: MENSAGENS.telefone,
        email: MENSAGENS.email,
        documento: MENSAGENS.documento,
      },
    });
  });

  it('recusa campos que não são texto', () => {
    const resultado = validarCamposProposta({ nome: 123, telefone: 85912345678, email: null, documento: ['x'] });
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(Object.keys(resultado.erros)).toHaveLength(4);
  });

  it('nome precisa ter de 2 a 120 caracteres depois do trim', () => {
    expect(validarCamposProposta({ ...valida, nome: ' M ' })).toEqual({ ok: false, erros: { nome: MENSAGENS.nome } });
    expect(validarCamposProposta({ ...valida, nome: 'Ma' }).ok).toBe(true);
    expect(validarCamposProposta({ ...valida, nome: 'a'.repeat(120) }).ok).toBe(true);
    expect(validarCamposProposta({ ...valida, nome: 'a'.repeat(121) }).ok).toBe(false);
  });

  it('aponta só o campo inválido', () => {
    expect(validarCamposProposta({ ...valida, documento: '529.982.247-24' })).toEqual({
      ok: false,
      erros: { documento: MENSAGENS.documento },
    });
  });
});
