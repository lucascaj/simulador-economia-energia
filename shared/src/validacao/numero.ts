// Na API, só um number JSON finito é aceito. Texto ("0,87", "450"), null, NaN e Infinity são recusados.
export function lerNumeroEstrito(valor: unknown): number | null {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : null;
}
