import { describe, expect, it } from 'vitest';
import { validarTelefone } from './telefone';

describe('validarTelefone', () => {
  it('aceita fixo (10 dígitos) e celular (11), com ou sem máscara, e devolve só dígitos', () => {
    expect(validarTelefone('8532123456')).toBe('8532123456');
    expect(validarTelefone('(85) 3212-3456')).toBe('8532123456');
    expect(validarTelefone('85912345678')).toBe('85912345678');
    expect(validarTelefone('(85) 91234-5678')).toBe('85912345678');
  });

  it('recusa quantidade errada de dígitos', () => {
    expect(validarTelefone('853212345')).toBeNull();
    expect(validarTelefone('859123456789')).toBeNull();
    expect(validarTelefone('')).toBeNull();
  });

  it('recusa DDD com zero', () => {
    expect(validarTelefone('0532123456')).toBeNull();
    expect(validarTelefone('8032123456')).toBeNull();
  });

  it('recusa fixo que não começa de 2 a 5 e celular que não começa com 9', () => {
    expect(validarTelefone('8562123456')).toBeNull();
    expect(validarTelefone('85812345678')).toBeNull();
  });
});
