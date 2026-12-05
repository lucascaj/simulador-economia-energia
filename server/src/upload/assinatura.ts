import type { TipoArquivo } from '@simulador/shared';

// Primeiros bytes de cada tipo aceito (magic bytes). Extensão e mimetype vêm do cliente e podem mentir;
// a assinatura é lida do próprio conteúdo, então só o servidor confere.
const ASSINATURAS: Record<TipoArquivo, number[]> = {
  'image/jpeg': [0xff, 0xd8, 0xff],
  'image/png': [0x89, 0x50, 0x4e, 0x47],
  'application/pdf': [0x25, 0x50, 0x44, 0x46], // "%PDF"
};

export function assinaturaConfere(conteudo: Buffer, tipo: TipoArquivo): boolean {
  const esperada = ASSINATURAS[tipo];
  return conteudo.length >= esperada.length && esperada.every((byte, i) => conteudo[i] === byte);
}
