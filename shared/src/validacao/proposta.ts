import type { Proposta } from '../contratos';
import { MENSAGENS } from '../mensagens';
import { classificarDocumento } from './documento';
import { validarEmail } from './email';
import type { ErrosDeCampo, Validacao } from './resultado';
import { validarTelefone } from './telefone';

export type DadosClienteNormalizados = Proposta['cliente'];

export const NOME_MIN_CARACTERES = 2;
export const NOME_MAX_CARACTERES = 120;

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor : '';
}

// Confere nome, telefone, e-mail e documento e devolve todos os erros de uma vez.
// Normaliza ao validar: trim no nome, e-mail em minúsculas, telefone e documento só com dígitos.
// A simulação e o arquivo da proposta têm validadores próprios (simulacao.ts e arquivo.ts).
export function validarCamposProposta(campos: Record<string, unknown>): Validacao<DadosClienteNormalizados> {
  const erros: ErrosDeCampo = {};

  const nome = texto(campos.nome).trim();
  if (nome.length < NOME_MIN_CARACTERES || nome.length > NOME_MAX_CARACTERES) erros.nome = MENSAGENS.nome;

  const telefone = validarTelefone(texto(campos.telefone));
  if (telefone === null) erros.telefone = MENSAGENS.telefone;

  const email = validarEmail(texto(campos.email));
  if (email === null) erros.email = MENSAGENS.email;

  const documento = classificarDocumento(texto(campos.documento));
  if (documento === null) erros.documento = MENSAGENS.documento;

  if (Object.keys(erros).length > 0 || telefone === null || email === null || documento === null) {
    return { ok: false, erros };
  }

  return {
    ok: true,
    valor: { nome, telefone, email, documento: documento.digitos, tipoDocumento: documento.tipo },
  };
}
