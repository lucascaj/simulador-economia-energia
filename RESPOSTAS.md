# Respostas

## 5. Erro de produção

Trecho de `docs/incidente.log`:

```
2026-11-18T14:05:47.103Z ERROR POST /simulations 500 4ms body={"consumoKwh":"450","tarifa":"0,87","tipoLigacao":"monofasico","desconto":20}
Error: Valor monetário inválido: NaN
    at formatarReais (/app/src/dinheiro.ts:6:11)
```

### O que aconteceu

O cliente enviou uma simulação com `"tarifa": "0,87"`, como texto e com vírgula, embora a API esperasse um número. Como o servidor não validava a entrada, essa string foi convertida com `Number`, que devolveu `NaN` (not a number) por causa da vírgula. Isso também explica por que `"consumoKwh": "780"` passou antes: sem vírgula, a conversão funciona. O `NaN` se espalhou por todo o cálculo e, ao formatar o resultado em reais, a função `formatarReais` lançou um erro. Como esse erro não era tratado, o servidor respondeu 500 (erro interno), quando deveria ter recusado a entrada com 400.

### Como foi corrigido

A API passou a validar a entrada antes do cálculo com `lerNumeroEstrito` (`shared/`), que só aceita `number` finito; o mesmo payload do log agora volta **400 `VALIDACAO`** com a mensagem em `campos.tarifa`, sem chegar ao cálculo. Um tratador central de erros (`server/src/erros.ts`) garante que qualquer erro inesperado vire uma resposta 500 no formato padrão, sem expor a stack. Na tela, `lerNumeroPtBr` converte `"0,87"` em `0.87` antes de enviar, então quem digita com vírgula continua sendo atendido. O caso tem teste de regressão nas rotas.
