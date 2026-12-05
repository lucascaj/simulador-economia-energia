// Na API, só um number JSON finito é aceito. Texto ("0,87", "450"), null, NaN e Infinity são recusados.
export function lerNumeroEstrito(valor: unknown): number | null {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : null;
}

const DECIMAL_SIMPLES = /^-?\d+([.,]\d+)?$/;
// Ponto de milhar só é aceito junto com vírgula decimal ("1.234,56"); "1.234" é lido como 1,234.
const COM_MILHAR = /^-?[1-9]\d{0,2}(\.\d{3})+,\d+$/;

// Na tela, o usuário digita no formato brasileiro: "0,87", "1.234,56" ou também "0.87".
// Devolve null para vazio ou texto que não é número; um number já finito passa direto.
export function lerNumeroPtBr(valor: unknown): number | null {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null;
  if (typeof valor !== 'string') return null;
  const texto = valor.trim();
  if (COM_MILHAR.test(texto)) return Number(texto.replace(/\./g, '').replace(',', '.'));
  if (DECIMAL_SIMPLES.test(texto)) return Number(texto.replace(',', '.'));
  return null;
}
