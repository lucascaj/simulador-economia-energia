import multer from 'multer';
import { LIMITE_ARQUIVO_BYTES } from '@simulador/shared';

// Arquivo fica em memória (até 10 MB) para ser validado antes de tocar o disco.
// Estourar um limite gera MulterError, traduzido em erros.ts (tamanho → 413, demais → 400).
export const receberArquivo = multer({
  storage: multer.memoryStorage(),
  limits: {
    // O busboy acusa o limite ao ATINGIR o valor; com +1, um arquivo de exatamente 10 MB passa.
    fileSize: LIMITE_ARQUIVO_BYTES + 1,
    files: 1,
    fields: 10,
    fieldSize: 100 * 1024,
  },
}).single('arquivo');

// O busboy (usado pelo Multer) lê o filename do multipart como latin1, mas os navegadores mandam UTF-8:
// "conta-março.pdf" chegaria como "conta-marÃ§o.pdf". Reinterpreta os bytes como UTF-8 quando
// isso resulta num texto válido; se não, mantém o nome como veio.
export function nomeOriginalUtf8(nome: string): string {
  if ([...nome].some((c) => c.charCodeAt(0) > 0xff)) return nome;
  const utf8 = Buffer.from(nome, 'latin1').toString('utf8');
  return utf8.includes('\uFFFD') ? nome : utf8;
}
