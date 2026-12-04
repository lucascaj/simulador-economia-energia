export type ErrosDeCampo = Record<string, string>;

export type Validacao<T> = { ok: true; valor: T } | { ok: false; erros: ErrosDeCampo };
