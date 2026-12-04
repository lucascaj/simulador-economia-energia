// Configuração dos testes da tela: matchers do jest-dom e limpeza do DOM após cada teste.
import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

afterEach(() => {
  cleanup();
});
