import { criarApp } from './app';
import { config } from './config';
import { abrirRepositorioPropostasJson } from './repositorios/propostas-json';
import { criarServicoPropostas } from './servicos/propostas';

// JSON corrompido faz a abertura falhar: o servidor não sobe, em vez de sobrescrever os dados.
try {
  const repositorio = await abrirRepositorioPropostasJson(config.DATA_DIR);
  const propostas = criarServicoPropostas({ repositorio, pastaUploads: config.UPLOADS_DIR });
  criarApp({ propostas }).listen(config.PORT, () => {
    console.log(`API em http://localhost:${config.PORT}`);
  });
} catch (erro) {
  console.error('Não foi possível iniciar o servidor:', erro);
  process.exit(1);
}
