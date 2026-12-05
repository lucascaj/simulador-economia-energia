import { describe, expect, it } from 'vitest';
import { MENSAGENS } from '../mensagens';
import { LIMITE_ARQUIVO_BYTES, tipoArquivoAceito, validarMetadadosArquivo } from './arquivo';

describe('tipoArquivoAceito', () => {
  it('aceita JPG, PNG e PDF quando extensão e mimetype combinam', () => {
    expect(tipoArquivoAceito('conta.jpg', 'image/jpeg')).toBe('image/jpeg');
    expect(tipoArquivoAceito('conta.JPEG', 'image/jpeg')).toBe('image/jpeg');
    expect(tipoArquivoAceito('conta.png', 'image/png')).toBe('image/png');
    expect(tipoArquivoAceito('conta.novembro.pdf', 'application/pdf')).toBe('application/pdf');
  });

  it('recusa extensão que não combina com o mimetype', () => {
    expect(tipoArquivoAceito('conta.pdf', 'image/png')).toBeNull();
    expect(tipoArquivoAceito('conta', 'application/pdf')).toBeNull();
  });

  it('recusa tipos fora da lista', () => {
    expect(tipoArquivoAceito('conta.gif', 'image/gif')).toBeNull();
    expect(tipoArquivoAceito('conta.exe', 'application/octet-stream')).toBeNull();
  });
});

describe('validarMetadadosArquivo', () => {
  it('aceita arquivo válido no limite de 10 MB', () => {
    expect(validarMetadadosArquivo({ nome: 'c.pdf', tipo: 'application/pdf', tamanhoBytes: LIMITE_ARQUIVO_BYTES })).toBeNull();
  });

  it('recusa acima de 10 MB', () => {
    expect(
      validarMetadadosArquivo({ nome: 'c.pdf', tipo: 'application/pdf', tamanhoBytes: LIMITE_ARQUIVO_BYTES + 1 }),
    ).toBe(MENSAGENS.arquivo.tamanho);
  });

  it('recusa tipo não aceito', () => {
    expect(validarMetadadosArquivo({ nome: 'c.gif', tipo: 'image/gif', tamanhoBytes: 100 })).toBe(MENSAGENS.arquivo.tipo);
  });
});
