import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Pasta server/, independente de onde o comando foi rodado.
const PASTA_SERVER = join(dirname(fileURLToPath(import.meta.url)), '..');

// Configuração lida do ambiente, com padrões que fazem `npm run dev:server` funcionar sem passos extras.
// Os testes não usam estes valores: passam pastas temporárias direto para os repositórios e serviços.
export const config = {
  PORT: Number(process.env.PORT) || 3333,
  DATA_DIR: resolve(process.env.DATA_DIR ?? join(PASTA_SERVER, 'data')),
  UPLOADS_DIR: resolve(process.env.UPLOADS_DIR ?? join(PASTA_SERVER, 'uploads')),
};
