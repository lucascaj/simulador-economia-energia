import { describe, expect, it } from 'vitest';
import { validarEmail } from './email';

describe('validarEmail', () => {
  it('aceita e normaliza com trim e minúsculas', () => {
    expect(validarEmail('maria@exemplo.com')).toBe('maria@exemplo.com');
    expect(validarEmail('  Maria.Souza@Exemplo.COM.br ')).toBe('maria.souza@exemplo.com.br');
  });

  it('recusa formatos inválidos', () => {
    for (const email of ['', 'maria', 'maria@', '@exemplo.com', 'maria@exemplo', 'ma ria@exemplo.com', 'a@b@c.com']) {
      expect(validarEmail(email)).toBeNull();
    }
  });

  it('recusa acima de 254 caracteres', () => {
    const local = 'a'.repeat(64);
    const dominio = `${'b'.repeat(185)}.com`; // 64 + 1 + 189 = 254
    expect(validarEmail(`${local}@${dominio}`)).not.toBeNull();
    expect(validarEmail(`${local}a@${dominio}`)).toBeNull();
  });
});
