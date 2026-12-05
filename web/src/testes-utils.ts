import { vi } from 'vitest';

// Resposta JSON falsa para substituir o fetch nos testes.
export function respostaJson(status: number, corpo: unknown): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function mockFetch(...respostas: Response[]) {
  const fn = vi.fn<typeof fetch>();
  for (const r of respostas) fn.mockResolvedValueOnce(r);
  vi.stubGlobal('fetch', fn);
  return fn;
}
