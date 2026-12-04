import { criarApp } from './app';

const port = Number(process.env.PORT) || 3333;
criarApp().listen(port, () => {
  console.log(`API em http://localhost:${port}`);
});
