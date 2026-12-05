import { apenasDigitos } from '../formatacao/mascaras';

export type TipoDocumento = 'cpf' | 'cnpj';

function todosIguais(digitos: string): boolean {
  return /^(\d)\1*$/.test(digitos);
}

// Dígito verificador no padrão módulo 11: soma dos dígitos × pesos; resto < 2 vira 0, senão 11 − resto.
function digitoVerificador(digitos: string, pesos: number[]): number {
  const soma = pesos.reduce((total, peso, i) => total + Number(digitos[i]) * peso, 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

// Recebe só dígitos. CPF: pesos 10..2 para o 1º verificador e 11..2 para o 2º.
export function validarCpf(digitos: string): boolean {
  if (!/^\d{11}$/.test(digitos) || todosIguais(digitos)) return false;
  const d1 = digitoVerificador(digitos, [10, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = digitoVerificador(digitos, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d1 === Number(digitos[9]) && d2 === Number(digitos[10]);
}

// Recebe só dígitos. CNPJ: pesos 5,4,3,2,9..2 para o 1º verificador e 6,5,4,3,2,9..2 para o 2º.
export function validarCnpj(digitos: string): boolean {
  if (!/^\d{14}$/.test(digitos) || todosIguais(digitos)) return false;
  const d1 = digitoVerificador(digitos, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = digitoVerificador(digitos, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  return d1 === Number(digitos[12]) && d2 === Number(digitos[13]);
}

// Aceita com ou sem máscara: 11 dígitos = CPF, 14 = CNPJ. Devolve null se não for um documento válido.
export function classificarDocumento(texto: string): { tipo: TipoDocumento; digitos: string } | null {
  const digitos = apenasDigitos(texto);
  if (digitos.length === 11 && validarCpf(digitos)) return { tipo: 'cpf', digitos };
  if (digitos.length === 14 && validarCnpj(digitos)) return { tipo: 'cnpj', digitos };
  return null;
}
