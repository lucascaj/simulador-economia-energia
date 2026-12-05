import { useState, type FormEvent } from 'react';
import {
  DESCONTO_MAXIMO,
  DESCONTO_MINIMO,
  TIPOS_LIGACAO,
  lerNumeroPtBr,
  validarEntradaSimulacao,
  type ErrosDeCampo,
  type Simulacao,
} from '@simulador/shared';
import { ErroDaApi, criarSimulacao } from '../api';
import { NOMES_LIGACAO } from '../formatacao';

interface Props {
  aoCriar: (simulacao: Simulacao) => void;
}

type Campos = { consumoKwh: string; tarifa: string; tipoLigacao: string; desconto: string };

const VAZIO: Campos = { consumoKwh: '', tarifa: '', tipoLigacao: '', desconto: '' };

// Texto digitado → número; se não for número, manda o texto para o validador apontar o erro.
const paraNumero = (texto: string): unknown => (texto.trim() === '' ? undefined : lerNumeroPtBr(texto) ?? texto);

export function FormularioSimulacao({ aoCriar }: Props) {
  const [campos, setCampos] = useState<Campos>(VAZIO);
  const [erros, setErros] = useState<ErrosDeCampo>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  function alterar(nome: keyof Campos, valor: string) {
    setCampos((atual) => ({ ...atual, [nome]: valor }));
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setErroGeral(null);

    // Mesmo validador do servidor: com campo vazio ou inválido, nada é enviado.
    const validacao = validarEntradaSimulacao({
      consumoKwh: paraNumero(campos.consumoKwh),
      tarifa: paraNumero(campos.tarifa),
      tipoLigacao: campos.tipoLigacao,
      desconto: paraNumero(campos.desconto),
    });
    if (!validacao.ok) {
      setErros(validacao.erros);
      return;
    }

    setErros({});
    setEnviando(true);
    try {
      aoCriar(await criarSimulacao(validacao.valor));
    } catch (erro) {
      if (erro instanceof ErroDaApi && erro.campos) setErros(erro.campos);
      else setErroGeral(erro instanceof Error ? erro.message : String(erro));
    } finally {
      setEnviando(false);
    }
  }

  function propsDoCampo(nome: keyof Campos) {
    return {
      id: nome,
      name: nome,
      value: campos[nome],
      'aria-invalid': erros[nome] ? true : undefined,
      'aria-describedby': erros[nome] ? `${nome}-erro` : undefined,
    };
  }

  const erroDoCampo = (nome: keyof Campos) =>
    erros[nome] ? (
      <p id={`${nome}-erro`} className="erro-campo">
        {erros[nome]}
      </p>
    ) : null;

  return (
    <form onSubmit={enviar} noValidate>
      <div>
        <label htmlFor="consumoKwh">Consumo mensal (kWh)</label>
        <input
          {...propsDoCampo('consumoKwh')}
          inputMode="decimal"
          onChange={(e) => alterar('consumoKwh', e.target.value)}
        />
        {erroDoCampo('consumoKwh')}
      </div>

      <div>
        <label htmlFor="tarifa">Tarifa (R$/kWh)</label>
        <input
          {...propsDoCampo('tarifa')}
          inputMode="decimal"
          placeholder="0,87"
          onChange={(e) => alterar('tarifa', e.target.value)}
        />
        {erroDoCampo('tarifa')}
      </div>

      <div>
        <label htmlFor="tipoLigacao">Tipo de ligação</label>
        <select {...propsDoCampo('tipoLigacao')} onChange={(e) => alterar('tipoLigacao', e.target.value)}>
          <option value="">Selecione</option>
          {TIPOS_LIGACAO.map((tipo) => (
            <option key={tipo} value={tipo}>
              {NOMES_LIGACAO[tipo]}
            </option>
          ))}
        </select>
        {erroDoCampo('tipoLigacao')}
      </div>

      <div>
        <label htmlFor="desconto">
          Desconto (%, de {DESCONTO_MINIMO} a {DESCONTO_MAXIMO})
        </label>
        <input
          {...propsDoCampo('desconto')}
          inputMode="decimal"
          onChange={(e) => alterar('desconto', e.target.value)}
        />
        {erroDoCampo('desconto')}
      </div>

      {erroGeral && <p role="alert">{erroGeral}</p>}

      <button type="submit" disabled={enviando}>
        {enviando ? 'Calculando...' : 'Simular'}
      </button>
    </form>
  );
}
