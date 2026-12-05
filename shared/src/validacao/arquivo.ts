import type { Proposta } from '../contratos';
import { MENSAGENS } from '../mensagens';

export type TipoArquivo = Proposta['arquivo']['tipo'];

// 10 MB. A tela confere com File.size e o servidor passa o mesmo valor ao limits.fileSize do Multer.
export const LIMITE_ARQUIVO_BYTES = 10 * 1024 * 1024;

// Tipos aceitos e as extensões válidas para cada um. A tela usa no accept do input;
// o servidor confere extensão + mimetype e, só lá, a assinatura dos primeiros bytes.
export const TIPOS_ARQUIVO_ACEITOS: Record<TipoArquivo, readonly string[]> = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'application/pdf': ['.pdf'],
};

function extensao(nome: string): string {
  const ponto = nome.lastIndexOf('.');
  return ponto === -1 ? '' : nome.slice(ponto).toLowerCase();
}

// Tipo aceito só quando o mimetype está na lista e a extensão do nome combina com ele.
export function tipoArquivoAceito(nome: string, tipo: string): TipoArquivo | null {
  const extensoes = TIPOS_ARQUIVO_ACEITOS[tipo as TipoArquivo];
  return extensoes?.includes(extensao(nome)) ? (tipo as TipoArquivo) : null;
}

// Confere nome, tipo e tamanho (sem ler o conteúdo). Devolve a mensagem de erro ou null se estiver ok.
export function validarMetadadosArquivo(a: { nome: string; tipo: string; tamanhoBytes: number }): string | null {
  if (a.tamanhoBytes > LIMITE_ARQUIVO_BYTES) return MENSAGENS.arquivo.tamanho;
  if (tipoArquivoAceito(a.nome, a.tipo) === null) return MENSAGENS.arquivo.tipo;
  return null;
}
