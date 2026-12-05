import { describe, expect, it } from 'vitest';
import { nomeOriginalUtf8 } from './multer';

describe('nomeOriginalUtf8', () => {
  it('corrige nome UTF-8 lido como latin1', () => {
    expect(nomeOriginalUtf8(Buffer.from('conta-março.pdf', 'utf8').toString('latin1'))).toBe('conta-março.pdf');
  });

  it('mantém nomes ASCII e nomes que não são UTF-8 válido', () => {
    expect(nomeOriginalUtf8('conta.pdf')).toBe('conta.pdf');
    expect(nomeOriginalUtf8('conta-março.pdf')).toBe('conta-março.pdf');
  });

  it('mantém nome que já veio decodificado com caracteres fora do latin1', () => {
    expect(nomeOriginalUtf8('conta-€.pdf')).toBe('conta-€.pdf');
  });
});
