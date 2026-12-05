// Máscaras de apresentação. Telefone e documento trafegam e ficam guardados só com dígitos;
// a tela aplica a máscara ao digitar e ao exibir (ARCHITECTURE.md, seção 3).

export function apenasDigitos(texto: string): string {
  return texto.replace(/\D/g, '');
}

// Aplica um molde como "(##) #####-####" aos dígitos, parando onde os dígitos acabam.
// Assim a mesma função serve para o campo sendo digitado ("859" → "(85) 9") e para o valor completo.
function aplicarMolde(digitos: string, molde: string): string {
  let saida = '';
  let i = 0;
  for (const caractere of molde) {
    if (i >= digitos.length) break;
    if (caractere === '#') saida += digitos[i++];
    else saida += caractere;
  }
  return saida;
}

// Fixo (10 dígitos): (85) 3212-3456. Celular (11 dígitos): (85) 91234-5678.
export function mascararTelefone(texto: string): string {
  const digitos = apenasDigitos(texto).slice(0, 11);
  const molde = digitos.length <= 10 ? '(##) ####-####' : '(##) #####-####';
  return aplicarMolde(digitos, molde);
}

// CPF (até 11 dígitos): 529.982.247-25. CNPJ (12 a 14 dígitos): 11.222.333/0001-81.
export function mascararDocumento(texto: string): string {
  const digitos = apenasDigitos(texto).slice(0, 14);
  const molde = digitos.length <= 11 ? '###.###.###-##' : '##.###.###/####-##';
  return aplicarMolde(digitos, molde);
}
