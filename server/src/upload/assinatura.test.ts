import { describe, expect, it } from 'vitest';
import { assinaturaConfere } from './assinatura';

const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PDF = Buffer.from('%PDF-1.7\n');

describe('assinaturaConfere', () => {
  it('aceita quando os primeiros bytes batem com o tipo', () => {
    expect(assinaturaConfere(JPG, 'image/jpeg')).toBe(true);
    expect(assinaturaConfere(PNG, 'image/png')).toBe(true);
    expect(assinaturaConfere(PDF, 'application/pdf')).toBe(true);
  });

  it('recusa conteúdo de outro tipo', () => {
    expect(assinaturaConfere(PNG, 'image/jpeg')).toBe(false);
    expect(assinaturaConfere(JPG, 'application/pdf')).toBe(false);
    expect(assinaturaConfere(Buffer.from('MZ executável'), 'image/png')).toBe(false);
  });

  it('recusa arquivo vazio ou menor que a assinatura', () => {
    expect(assinaturaConfere(Buffer.alloc(0), 'application/pdf')).toBe(false);
    expect(assinaturaConfere(Buffer.from([0xff, 0xd8]), 'image/jpeg')).toBe(false);
  });
});
