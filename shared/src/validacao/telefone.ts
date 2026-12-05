import { apenasDigitos } from '../formatacao/mascaras';

// DDD com os dois dígitos de 1 a 9. Fixo: 10 dígitos, número começando de 2 a 5.
// Celular: 11 dígitos, número começando com 9.
const FIXO = /^[1-9]{2}[2-5]\d{7}$/;
const CELULAR = /^[1-9]{2}9\d{8}$/;

// Aceita com ou sem máscara. Devolve só os dígitos se for válido, senão null.
export function validarTelefone(texto: string): string | null {
  const digitos = apenasDigitos(texto);
  return FIXO.test(digitos) || CELULAR.test(digitos) ? digitos : null;
}
