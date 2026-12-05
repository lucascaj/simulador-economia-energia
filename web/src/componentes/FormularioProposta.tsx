import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  MENSAGENS,
  TIPOS_ARQUIVO_ACEITOS,
  mascararDocumento,
  mascararTelefone,
  validarCamposProposta,
  validarMetadadosArquivo,
  type ErrosDeCampo,
  type Proposta,
  type Simulacao,
} from '@simulador/shared';
import { ErroDaApi, criarProposta } from '../api';

interface Props {
  simulacao: Simulacao;
  aoEnviar?: (proposta: Proposta) => void;
}

type Campos = { nome: string; telefone: string; email: string; documento: string };
type NomeCampo = keyof Campos | 'arquivo';

const VAZIO: Campos = { nome: '', telefone: '', email: '', documento: '' };

// Extensões do shared no accept do input: o seletor do sistema já filtra JPG, PNG e PDF.
const ACCEPT = Object.values(TIPOS_ARQUIVO_ACEITOS).flat().join(',');

// Máscara aplicada enquanto a pessoa digita; o validador tira a máscara antes de enviar.
const MASCARAS: Partial<Record<keyof Campos, (texto: string) => string>> = {
  telefone: mascararTelefone,
  documento: mascararDocumento,
};

function validarArquivo(arquivo: File | null): string | null {
  if (!arquivo) return MENSAGENS.arquivo.ausente;
  return validarMetadadosArquivo({ nome: arquivo.name, tipo: arquivo.type, tamanhoBytes: arquivo.size });
}

// Erros "simulacao.<campo>" não têm campo nesta tela (a entrada veio da simulação), então viram alerta geral.
function separarErros(campos: ErrosDeCampo): { doFormulario: ErrosDeCampo; daSimulacao: string[] } {
  const doFormulario: ErrosDeCampo = {};
  const daSimulacao: string[] = [];
  for (const [campo, mensagem] of Object.entries(campos)) {
    if (campo === 'simulacao' || campo.startsWith('simulacao.') || campo === 'simulacaoId') daSimulacao.push(mensagem);
    else doFormulario[campo] = mensagem;
  }
  return { doFormulario, daSimulacao };
}

export function FormularioProposta({ simulacao, aoEnviar }: Props) {
  const [campos, setCampos] = useState<Campos>(VAZIO);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [erros, setErros] = useState<ErrosDeCampo>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviada, setEnviada] = useState<Proposta | null>(null);
  const [enviando, setEnviando] = useState(false);
  // Trocar a key do input de arquivo é o jeito de limpá-lo depois do envio (input file não aceita value).
  const [versaoArquivo, setVersaoArquivo] = useState(0);

  function alterar(nome: keyof Campos, valor: string) {
    const mascarar = MASCARAS[nome];
    setCampos((atual) => ({ ...atual, [nome]: mascarar ? mascarar(valor) : valor }));
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setErroGeral(null);
    setEnviada(null);

    // Mesmos validadores do servidor: com algum campo inválido, nada é enviado.
    const validacao = validarCamposProposta(campos);
    const errosLocais: ErrosDeCampo = validacao.ok ? {} : { ...validacao.erros };
    const erroArquivo = validarArquivo(arquivo);
    if (erroArquivo) errosLocais.arquivo = erroArquivo;
    if (!validacao.ok || !arquivo || erroArquivo) {
      setErros(errosLocais);
      return;
    }

    setErros({});
    setEnviando(true);
    try {
      const proposta = await criarProposta({ cliente: validacao.valor, simulacao, arquivo });
      setEnviada(proposta);
      setCampos(VAZIO);
      setArquivo(null);
      setVersaoArquivo((v) => v + 1);
      aoEnviar?.(proposta);
    } catch (erro) {
      if (erro instanceof ErroDaApi && erro.campos) {
        const { doFormulario, daSimulacao } = separarErros(erro.campos);
        setErros(doFormulario);
        if (daSimulacao.length > 0) setErroGeral(daSimulacao.join(' '));
      } else {
        setErroGeral(erro instanceof Error ? erro.message : String(erro));
      }
    } finally {
      setEnviando(false);
    }
  }

  function acessibilidade(nome: NomeCampo) {
    return {
      id: `proposta-${nome}`,
      name: nome,
      'aria-invalid': erros[nome] ? true : undefined,
      'aria-describedby': erros[nome] ? `proposta-${nome}-erro` : undefined,
    };
  }

  function propsDoCampo(nome: keyof Campos) {
    return {
      ...acessibilidade(nome),
      value: campos[nome],
      onChange: (e: ChangeEvent<HTMLInputElement>) => alterar(nome, e.target.value),
    };
  }

  const erroDoCampo = (nome: NomeCampo) =>
    erros[nome] ? (
      <p id={`proposta-${nome}-erro`} className="erro-campo">
        {erros[nome]}
      </p>
    ) : null;

  return (
    <section aria-labelledby="titulo-proposta">
      <h2 id="titulo-proposta">Enviar proposta</h2>
      <form onSubmit={enviar} noValidate>
        <div>
          <label htmlFor="proposta-nome">Nome</label>
          <input {...propsDoCampo('nome')} autoComplete="name" />
          {erroDoCampo('nome')}
        </div>

        <div>
          <label htmlFor="proposta-telefone">Telefone</label>
          <input {...propsDoCampo('telefone')} type="tel" inputMode="numeric" placeholder="(85) 91234-5678" />
          {erroDoCampo('telefone')}
        </div>

        <div>
          <label htmlFor="proposta-email">E-mail</label>
          <input {...propsDoCampo('email')} type="email" autoComplete="email" />
          {erroDoCampo('email')}
        </div>

        <div>
          <label htmlFor="proposta-documento">CPF ou CNPJ</label>
          <input {...propsDoCampo('documento')} inputMode="numeric" />
          {erroDoCampo('documento')}
        </div>

        <div>
          <label htmlFor="proposta-arquivo">Conta de luz (JPG, PNG ou PDF, até 10 MB)</label>
          <input
            {...acessibilidade('arquivo')}
            key={versaoArquivo}
            type="file"
            accept={ACCEPT}
            onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
          />
          {erroDoCampo('arquivo')}
        </div>

        {erroGeral && <p role="alert">{erroGeral}</p>}
        {enviada && <p role="status">Proposta enviada para {enviada.cliente.nome}.</p>}

        <button type="submit" disabled={enviando}>
          {enviando ? 'Enviando...' : 'Enviar proposta'}
        </button>
      </form>
    </section>
  );
}
