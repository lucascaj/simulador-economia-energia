export const EMAIL_MAX_CARACTERES = 254;

// Formato algo@dominio.tld, sem espaços. Não tenta cobrir a RFC inteira: a confirmação real é o contato.
const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Faz trim e passa para minúsculas. Devolve o e-mail normalizado se for válido, senão null.
export function validarEmail(texto: string): string | null {
  const email = texto.trim().toLowerCase();
  return email.length <= EMAIL_MAX_CARACTERES && FORMATO_EMAIL.test(email) ? email : null;
}
