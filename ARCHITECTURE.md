# Arquitetura: simulador de economia na conta de luz

Contratos de referência do projeto (rotas, JSON, códigos HTTP e persistência). Mudou um contrato, atualize este arquivo no mesmo commit.

**Stack:** Node 20+, TypeScript estrito, Express 4 + Multer 2, React 18 + Vite 5, Vitest. Monorepo com npm workspaces `server`, `web` e `shared`.

## 1. Estrutura

```
shared/   TS puro, sem dependências: tipos dos contratos, validadores, máscaras e mensagens de erro
server/   Express :3333  →  rotas → validação → serviço → repositório
  src/app.ts (criarApp, testável sem listen) · index.ts (config e listen) · calculo.ts
  data/     proposals.json   (gitignored)
  uploads/  <id>.<ext>       (gitignored)
web/      React + Vite :5173, chama a API por /api (proxy); páginas #/ (simulador) e #/propostas
```

Fluxo de um pedido:

```
Navegador (React :5173) ──/api (proxy do Vite)──▶ Express :3333
                                                    rota → validação → serviço (cálculo) → repositório
                                                                                              │
                                                       simulações: memória · propostas: data/proposals.json + uploads/ (arquivos enviados)
web/ e server/ importam as mesmas regras de shared/ (validadores, tipos, mensagens)
```

Princípios: o servidor é a autoridade (revalida tudo); cada regra vive num lugar só (`shared/`); entrada é `unknown` até ser validada; o servidor devolve números e a tela formata; todo erro tem o mesmo formato e nunca expõe stack.

## 2. Regra de cálculo

Com `disp` = 30/50/100 kWh (mono/bi/tri) e `d = desconto / 100`:

```
valorSemDesconto = max(consumo, disp) × tarifa
valorComDesconto = disp × tarifa + max(consumo − disp, 0) × tarifa × (1 − d)   // disponibilidade sem desconto
economiaMensal   = valorSemDesconto − valorComDesconto
economiaAnual    = economiaMensal (já arredondada) × 12
```

Saídas arredondadas em centavos. Exemplo 1 do README: 300 / 259,50 / 40,50 / 486,00. O `calculo.ts` atual aplica o desconto também sobre a disponibilidade (dá 255,00) e será corrigido com testes antes. O serviço confere `Number.isFinite` no resultado como segunda defesa (500 se falhar).

## 3. Contratos da API

JSON UTF-8, campos em camelCase português, IDs UUID v4, datas ISO 8601 UTC, valores em reais como `number`. Listas vêm ordenadas da mais recente para a mais antiga; vazio é `[]`.

**Erro (todas as rotas):**

```json
{ "erro": { "codigo": "VALIDACAO", "mensagem": "Alguns campos estão inválidos.",
            "campos": { "tarifa": "Informe a tarifa em R$/kWh como número." } } }
```

`campos` lista todos os erros de uma vez. Comuns: 404 `ROTA_NAO_ENCONTRADA`, 500 `ERRO_INTERNO`.

### `POST /simulations` e `GET /simulations`

Corpo: `{ "consumoKwh": 300, "tarifa": 1.0, "tipoLigacao": "monofasico", "desconto": 15 }`

- `consumoKwh`, `tarifa`: `number` finito > 0. `desconto`: `number` entre 5 e 30 (inclusive). `tipoLigacao`: `monofasico | bifasico | trifasico`.
- A API só aceita `number`: string (`"0,87"`, `"450"`), `null` ou campo ausente vira 400. Campos extras são ignorados.

| HTTP | Quando |
|---|---|
| 201 | `{ id, criadaEm, entrada, resultado }` |
| 400 `JSON_INVALIDO` | corpo não é JSON válido |
| 400 `VALIDACAO` | qualquer regra violada, corpo vazio ou não objeto |

`GET` → 200 com a lista. Simulações ficam só em memória, como pede o README (reiniciar o servidor zera a lista).

### `POST /proposals` e `GET /proposals`

`multipart/form-data` com: `nome` (2 a 120 caracteres), `telefone` (10 ou 11 dígitos, com ou sem máscara), `email`, `documento` (CPF ou CNPJ com dígitos verificadores válidos), `simulacao` (JSON da entrada, validado pelo mesmo validador), `simulacaoId` (opcional, UUID) e `arquivo` (1 arquivo JPG, PNG ou PDF, até 10 MB).

Erros dentro de `simulacao` voltam em `campos` com prefixo (`"simulacao.tarifa"`); JSON ilegível volta em `campos.simulacao`.

O servidor recalcula o resultado a partir da entrada e guarda um snapshot `{ entrada, resultado }`; o resultado enviado pelo cliente é ignorado. Telefone e documento são guardados só com dígitos. A resposta nunca expõe o caminho do arquivo em disco.

| HTTP | Quando |
|---|---|
| 201 | `{ id, criadaEm, cliente, simulacao, arquivo: { nomeOriginal, tipo, tamanhoBytes } }` |
| 400 `VALIDACAO` | campo inválido ou ausente, arquivo ausente ou mais de um |
| 413 `ARQUIVO_MUITO_GRANDE` | arquivo acima de 10 MB |
| 415 `TIPO_ARQUIVO_NAO_SUPORTADO` | extensão, mimetype ou assinatura (magic bytes) não são JPG/PNG/PDF |
| 415 `CONTENT_TYPE_INVALIDO` | requisição não é multipart |

Precedência: 413 > 400 > 415. `GET` → 200 com a lista.

### `GET /proposals/:id/file`

| HTTP | Quando |
|---|---|
| 200 | bytes do arquivo, `Content-Type` original e `Content-Disposition` com o nome original |
| 404 `PROPOSTA_NAO_ENCONTRADA` | `id` não é UUID ou não existe |
| 404 `ARQUIVO_NAO_ENCONTRADO` | proposta existe, arquivo sumiu do disco |

O caminho vem do registro salvo, nunca da URL, e é conferido para ficar dentro de `uploads/`.

## 4. Validação compartilhada

Validadores são funções puras em `shared/`, usadas pela tela e pelo servidor, com a assinatura `Validacao<T> = { ok: true; valor } | { ok: false; erros }`. Eles normalizam o valor (trim, e-mail minúsculo, só dígitos) e usam as mesmas mensagens nos dois lados. Tamanho e tipo de arquivo são espelhados com as mesmas constantes; magic bytes só no servidor.

O caso do incidente (`"tarifa": "0,87"`): a tela usa `lerNumeroPtBr`, que converte `"0,87"` em `0.87` antes de enviar; a API usa `lerNumeroEstrito`, que só aceita `number` finito. O mesmo payload que gerou 500 em 18/11 agora devolve **400 `VALIDACAO`** com `campos.tarifa`, sem chegar ao cálculo.

## 5. Persistência

- **Simulações:** memória.
- **Propostas:** `server/data/proposals.json` (`{ "versao": 1, "propostas": [...] }`). Gravação atômica (`.tmp` + `rename`) e escritas em fila. JSON corrompido no boot impede o servidor de subir, em vez de sobrescrever dados.
- **Arquivos:** `server/uploads/<id>.<ext>`, nunca com o nome enviado pelo usuário. Upload em memória → valida → grava arquivo → grava JSON; se o JSON falhar, o arquivo é apagado.
- **Postgres (opcional):** repositório com a mesma interface, ativado só se `DATABASE_URL` existir. Sem a variável, usa JSON, e `npm run dev:server` continua sem passos extras.

## 6. Testes

Vitest nos três workspaces; `supertest` nas rotas; Testing Library + jsdom na tela; pastas temporárias para dados e uploads. `npm test` na raiz roda tudo.

- **Cálculo:** exemplos 1 e 2 do README, consumo igual e logo acima da disponibilidade, desconto 5% e 30%, arredondamento.
- **Validação:** números pt-BR e estritos, payload do incidente, CPF/CNPJ, telefone, e-mail, nome, arquivo e máscaras.
- **Rotas:** cada código de resposta acima, incluindo o teste de regressão do incidente (400), 413/415, ordem das listas, download e 404s.
- **Repositório JSON:** persiste entre instâncias, escritas concorrentes sem perda, JSON corrompido.
- **Tela:** erros por campo, `"0,87"` enviado como `0.87`, máscaras, erros do servidor no campo certo, navegação.

## 7. Decisões principais

| Decisão | Por quê |
|---|---|
| API aceita só `number`; a tela converte vírgula | Elimina a classe de erro do incidente |
| Desconto de 5 a 30, inclusive | "vai de 5% a 30%" lido como intervalo fechado |
| Arredondar em centavos só no fim do cálculo, no servidor, antes da resposta; anual = mensal arredondada × 12 | Bate com os exemplos do README |
| Proposta manda a entrada e o servidor recalcula | Simulações vivem em memória e somem ao reiniciar; e o servidor não confia em resultado vindo de fora (quem chama a API direto poderia mandar uma economia falsa) |
| Telefone e documento só com dígitos | Um formato canônico; máscara é apresentação |
| Validação em `shared/`, sem biblioteca | Uma fonte de verdade; regras poucas e específicas |
| JSON + pasta; Postgres opcional | Mantém o "Como rodar" sem passos extras |
| Navegação por hash, sem react-router | Duas telas não justificam a dependência |
