# Simulador de economia na conta de luz

Desafio técnico para a vaga de trainee. Prazo: **sábado, 05/12, até as 23h**. Tempo estimado: **entre 8 e 10 horas**.

**Como entregar:** faça o desafio num repositório seu no GitHub (ou GitLab) e, até o fim do prazo, mande o link para a gente respondendo a mensagem em que você recebeu o desafio. O repositório pode ser público; se for privado, dê acesso para quem te enviou o desafio.

Depois da entrega, conversamos por uns 45 minutos sobre o que você fez. Nessa conversa vamos mexer no código juntos.

**Pode usar IA** (ChatGPT, Claude, Copilot, Cursor, o que preferir). Só diga no README onde usou. Na conversa você vai precisar explicar e alterar o que entregou.

## Como rodar

Precisa de Node 20 ou mais novo.

```bash
npm install
npm run dev:server   # API em http://localhost:3333 (GET /health responde {"ok":true})
npm run dev:web      # tela em http://localhost:5173 (chama a API por /api)
npm test             # testes do servidor (vitest)
npm run typecheck    # checagem de tipos do servidor e da tela
npm run build        # build da tela (web/dist)
```

Rode `dev:server` e `dev:web` em dois terminais. Antes do primeiro commit, crie o seu repositório com `git init` nesta pasta.

## O contexto

A Sunne oferece energia com desconto na conta de luz. Um cliente quer saber quanto economizaria: ele informa os dados da conta de luz dele e o simulador mostra quanto ele paga hoje, quanto pagaria com o desconto e quanto economiza no mês e no ano. Se gostar do resultado, ele pede uma proposta, deixando os dados de contato e um arquivo (por exemplo, a foto da conta de luz).

### Os termos da conta de luz

- **Consumo (kWh)**: quanta energia a casa gastou no mês, em quilowatt-hora. Vem impresso na conta de luz. Ex.: 300 kWh.
- **Tarifa (R$ por kWh)**: quanto custa cada kWh. Ex.: R$ 0,95 por kWh. Consumo × tarifa dá o valor da conta.
- **Tipo de ligação**: como a casa está ligada à rede elétrica. Pode ser **monofásico** (casas pequenas, a maioria), **bifásico** ou **trifásico** (casas maiores e comércios). Também vem na conta.
- **Custo de disponibilidade**: é um consumo mínimo que a distribuidora de energia cobra todo mês, mesmo que o cliente gaste menos, só por ele estar ligado à rede. Ele depende do tipo de ligação: **30 kWh no monofásico, 50 kWh no bifásico e 100 kWh no trifásico**.
- **Desconto (%)**: o percentual que a Sunne oferece sobre a energia.

### Regras do cálculo

1. **Entrada**: consumo do mês (kWh), tarifa (R$ por kWh), tipo de ligação e desconto (%). Na API, o tipo de ligação vai como `monofasico`, `bifasico` ou `trifasico`. Consumo e tarifa são maiores que zero.
2. **O custo de disponibilidade nunca tem desconto.** Todo cliente paga essa parte cheia.
3. **O desconto vale só sobre o consumo que passa da disponibilidade.**
4. **Consumo menor que a disponibilidade**: o cliente paga a disponibilidade (não o consumo) e não tem economia.
5. **O desconto vai de 5% a 30%.** Fora disso, a simulação é recusada.
6. **O resultado** traz o valor sem desconto, o valor com desconto, a economia mensal e a economia anual (12 meses).

**Exemplo 1**: monofásico, 300 kWh, tarifa R$ 1,00, desconto de 15%.

- Sem desconto: 300 × R$ 1,00 = **R$ 300,00**.
- A disponibilidade do monofásico é 30 kWh: 30 × R$ 1,00 = R$ 30,00, sem desconto.
- O que passa da disponibilidade: 300 − 30 = 270 kWh. Com 15% de desconto: 270 × R$ 1,00 × 0,85 = R$ 229,50.
- Com desconto: R$ 30,00 + R$ 229,50 = **R$ 259,50**.
- Economia mensal: R$ 300,00 − R$ 259,50 = **R$ 40,50**. Economia anual: R$ 40,50 × 12 = **R$ 486,00**.

**Exemplo 2**: trifásico, 80 kWh, tarifa R$ 1,00, desconto de 20%.

- A disponibilidade do trifásico é 100 kWh, maior que o consumo. O cliente paga os 100 kWh: **R$ 100,00** sem desconto e **R$ 100,00** com desconto.
- Economia: **R$ 0,00** no mês e no ano.

## As atividades

### 1. O simulador

- **Backend** (`server/`): `POST /simulations` valida a entrada, calcula, guarda em memória e devolve o resultado. `GET /simulations` lista as simulações guardadas, da mais recente para a mais antiga.
- **Frontend** (`web/`): formulário, resultado e a lista das simulações anteriores.
- **Testes**: toda funcionalidade que você criar precisa de teste: a regra de cálculo, as duas rotas (inclusive os casos de erro) e o que achar importante no frontend. Pode usar o vitest que já está no servidor e adicionar o que precisar no frontend.

### 2. A proposta

Depois de simular, o cliente pode pedir uma proposta a partir do resultado.

- **Formulário** (aberto por um botão "Gerar proposta" no resultado da simulação), com todos os campos obrigatórios:
  - **Nome** do cliente.
  - **Telefone** com DDD, com máscara: `(85) 91234-5678` no celular e `(85) 3123-4567` no fixo.
  - **E-mail**.
  - **Documento**: CPF ou CNPJ, com máscara (`000.000.000-00` ou `00.000.000/0000-00`, conforme o que for digitado). O documento precisa ser válido, não basta ter o número certo de dígitos.
  - **Arquivo** (por exemplo, a foto da conta de luz): imagem JPG ou PNG, ou PDF, de até 10 MB.
- **Validação nos dois lados**: a tela mostra o erro de cada campo, e o servidor recusa o que vier inválido, mesmo que alguém chame a API sem passar pela tela.
- **Backend**: `POST /proposals` recebe o formulário com o arquivo (multipart), valida, guarda a proposta e o arquivo, e devolve a proposta criada. `GET /proposals` lista as propostas, da mais recente para a mais antiga. `GET /proposals/:id/file` baixa o arquivo da proposta. O `multer` já está instalado no servidor para receber o arquivo, se quiser usar.
- **Onde guardar**: não precisa de banco de dados. Basta guardar as propostas num arquivo JSON e os arquivos enviados numa pasta do projeto (`server/data` e `server/uploads` já estão no `.gitignore`). Se quiser usar um banco (SQLite, Postgres ou outro), é um **diferencial**, desde que o projeto continue rodando com os comandos de "Como rodar", ou que o README explique o passo a passo para subir o banco.
- A proposta guarda junto os dados e o resultado da simulação que a originou.
- **Testes**: a validação de cada campo, as rotas de proposta e o download, inclusive os casos de erro (campo faltando, documento inválido, arquivo grande demais ou de tipo não aceito, proposta que não existe).

### 3. A lista de propostas

Uma tela (`web/`) que lista todas as propostas criadas, da mais recente para a mais antiga, usando o `GET /proposals`.

- Cada proposta mostra os detalhes: nome, telefone, e-mail e documento do cliente (com as máscaras), a data em que foi criada e a simulação que a originou (consumo, tipo de ligação, desconto, valores e economia).
- O arquivo aparece pelo nome, e **clicar nele baixa o arquivo** (pelo `GET /proposals/:id/file`), com o nome original.
- Sem propostas, a tela diz que ainda não há nenhuma.
- Deve dar para ir do simulador para a lista e voltar.

### 4. A função de cálculo

O servidor já tem uma função de cálculo em `server/src/calculo.ts`, com um teste. Use essa função no seu backend e garanta que os testes cobrem as regras acima.

### 5. Um erro de produção

Em `docs/incidente.log` está um trecho do log de uma versão anterior desta API. Explique o que aconteceu e garanta que a sua versão não tem esse problema.

## O que entregar

- **O link do seu repositório** (veja "Como entregar" no começo deste README).
- **O histórico de commits**: faça commits pequenos ao longo do trabalho, cada um com uma mensagem que diga o que mudou. Não junte tudo num commit só no final; o histórico também é avaliado.
- **Os testes passando**: `npm test` roda sem erro, e cada funcionalidade tem o seu teste.
- Neste README, uma seção **Decisões**: o que você decidiu onde as regras não diziam, onde usou IA e o que faria com mais tempo.
- A resposta da atividade 5 em `RESPOSTAS.md`.

Se algo não estiver claro, você pode perguntar, ou decidir e explicar a decisão. As duas coisas contam.

## Decisões

- **Validação compartilhada em `shared/`.** Tela e servidor usam os mesmos validadores e as mesmas mensagens, sem biblioteca. Assim cada regra vive num lugar só, e o servidor revalida tudo o que a tela já validou.
- **A API aceita só `number`; a tela converte a vírgula.** Corrige a causa do incidente de 18/11: `"tarifa": "0,87"` deixa de virar `NaN` e erro 500 e passa a receber 400 com o erro no campo. Detalhes em [RESPOSTAS.md](RESPOSTAS.md).
- **Correção do desconto sobre a disponibilidade, com testes antes.** O `calculo.ts` original aplicava o desconto também sobre a taxa de disponibilidade (Exemplo 1 dava 255,00 em vez de 259,50). Primeiro escrevi testes com os exemplos do README, depois corrigi. Os valores são arredondados em centavos no fim, e a economia anual é a mensal arredondada × 12.
- **O servidor recalcula a simulação da proposta.** A proposta envia a entrada da simulação e o servidor recalcula o resultado, ignorando qualquer resultado vindo do cliente. Simulações ficam em memória e somem ao reiniciar, e quem chama a API direto poderia mandar uma economia falsa.
- **Simulações em memória; propostas em JSON + pasta de uploads, sem Postgres.** Como o README pede, simulações vivem em memória. Propostas vão para `server/data/proposals.json` (gravação atômica, escritas em fila) e os arquivos para `server/uploads/<id>.<ext>`. Deixei o Postgres de fora por causa do prazo: assim o projeto roda sem nenhum passo extra.
- **Upload com limite, tipos aceitos e checagem de assinatura.** Até 10 MB, só JPG, PNG ou PDF. O servidor confere extensão, mimetype e os primeiros bytes do arquivo (magic bytes), guarda com nome gerado e nunca expõe o caminho em disco. O download busca o caminho no registro salvo, nunca na URL.
- **Sem login.** A aba de propostas lista as propostas de todos os clientes, com CPF/CNPJ, telefone e e-mail. Num produto real ela ficaria atrás de um login de funcionário. Não implementei porque estava fora dos contratos e do prazo; vale notar que login não exigiria Postgres.
- **Navegação por hash, sem biblioteca.** `#/` (simulador) e `#/propostas`. Duas telas não justificam o react-router.
- **Visual inspirado na Sunne.** Topo vinho, botões laranja e cartões, com a fonte Poppins, seguindo a paleta do site da Sunne, sem usar logo, imagens ou textos dela.
- **Uso de IA.** Usei o Claude (Opus 5.5) para planejar a arquitetura, escrever código e testes e criar o estilo. Eu revisei e aprovei cada commit antes de ele ser feito, e escrevi a análise do incidente com base no meu entendimento, com revisão do Claude.
- **Com mais tempo.** Trocaria o JSON por Postgres (o repositório de propostas já tem uma interface própria, então seria uma nova implementação dela); colocaria login de funcionário na aba de propostas; escreveria testes de ponta a ponta no navegador cobrindo simular, gerar proposta e baixar o arquivo; e aprimorar o visual/design.
