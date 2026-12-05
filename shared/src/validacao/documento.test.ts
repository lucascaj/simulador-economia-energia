import { describe, expect, it } from 'vitest';
import { classificarDocumento, validarCnpj, validarCpf } from './documento';

describe('validarCpf', () => {
  it('aceita CPFs com dígitos verificadores corretos', () => {
    expect(validarCpf('52998224725')).toBe(true);
    expect(validarCpf('11144477735')).toBe(true);
  });

  it('recusa dígito verificador errado', () => {
    expect(validarCpf('52998224724')).toBe(false);
    expect(validarCpf('11144477736')).toBe(false);
  });

  it('recusa todos os dígitos iguais e tamanho errado', () => {
    expect(validarCpf('00000000000')).toBe(false);
    expect(validarCpf('11111111111')).toBe(false);
    expect(validarCpf('5299822472')).toBe(false);
    expect(validarCpf('529.982.247-25')).toBe(false); // recebe só dígitos
  });
});

describe('validarCnpj', () => {
  it('aceita CNPJs com dígitos verificadores corretos', () => {
    expect(validarCnpj('11222333000181')).toBe(true);
    expect(validarCnpj('11444777000161')).toBe(true);
  });

  it('recusa dígito verificador errado, dígitos iguais e tamanho errado', () => {
    expect(validarCnpj('11222333000182')).toBe(false);
    expect(validarCnpj('00000000000000')).toBe(false);
    expect(validarCnpj('1122233300018')).toBe(false);
  });
});

describe('classificarDocumento', () => {
  it('identifica CPF e CNPJ, com ou sem máscara, e devolve só os dígitos', () => {
    expect(classificarDocumento('529.982.247-25')).toEqual({ tipo: 'cpf', digitos: '52998224725' });
    expect(classificarDocumento(' 52998224725 ')).toEqual({ tipo: 'cpf', digitos: '52998224725' });
    expect(classificarDocumento('11.222.333/0001-81')).toEqual({ tipo: 'cnpj', digitos: '11222333000181' });
  });

  it('devolve null para documento inválido ou com outro tamanho', () => {
    expect(classificarDocumento('529.982.247-24')).toBeNull();
    expect(classificarDocumento('123456789012')).toBeNull();
    expect(classificarDocumento('')).toBeNull();
  });
});
