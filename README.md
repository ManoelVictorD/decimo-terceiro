# Décimo-Terceiro

> **O 13º cai na conta e os golpes chegam junto.** Jogo/simulador web em pt-BR: você decide para
> onde vai cada real do 13º em dezembro — dívidas, contas de janeiro, presentes com teto, reserva —
> enquanto eventos de golpe surgem (falso 13º antecipado, falsa central do banco, loja falsa, boleto
> falso de IPVA) e cada decisão de golpe vem com a explicação do sinal em linguagem simples.
> 100% local, offline, sem conta. [Jogar no GitHub Pages](https://manoelvictord.github.io/decimo-terceiro/)

## Captura de tela

![Captura de tela da interface do projeto](tests/visual/baseline-1440.png)

## A dor

Dezembro é o mês em que o dinheiro entra e some: o 13º chega, as dívidas, os presentes e as festas
levam tudo — e janeiro chega com IPVA, IPTU e material escolar sem reserva. Junto com o dinheiro
chegam os golpes de fim de ano: falso 13º antecipado por link, falsa central do banco pedindo senha,
loja falsa com preço impossível, boleto falso de IPVA por WhatsApp. Ninguém treina como defender o
dinheiro **antes** de perder — só existe notícia depois do prejuízo.

Este jogo é o treino: 10 dias de dezembro, 8 golpes reais com os sinais explicados, e o cálculo do
13º feito como manda a lei.

## Como jogar

1. **Monte o seu dezembro** — informe o salário mensal, os meses trabalhados em 2026 e os
   dependentes. O jogo calcula o seu 13º: bruto, 1ª parcela (na conta), INSS, IRRF, 2ª parcela
   (dia 20 de dezembro) e o líquido. O saldo inicial é o salário de dezembro + a 1ª parcela.
2. **Resolva o evento do dia** — em cada um dos 10 dias chega uma mensagem, uma ligação ou um
   anúncio. Leia com calma: 8 deles são golpes. A escolha certa evita a perda e vale pontos; a
   errada custa dinheiro de verdade (do jogo) e mostra os sinais que você deixou passar.
3. **Distribua o dinheiro** — depois do evento, divida o saldo entre **dívidas** (o cartão cobra
   5% de juros por turno sobre o que restar), **contas de janeiro** (IPVA R$ 780 + IPTU R$ 420 +
   material escolar R$ 650 = R$ 1.850), **presentes** (teto sugerido: 10% do 13º bruto) e
   **reserva** (meta: R$ 500). O que sobrar fica na conta — e paga as contas do mês ao fechar o dia.
4. **Feche o dia** — as contas do mês (60% do salário, divididas nos 10 dias) são descontadas. Se o
   saldo não cobrir, o jogo tira dos seus baldes — e avisa.
5. **Chegue a janeiro** — no fim, 5 finais diferentes conforme as escolhas. Placar máximo: 1000 pontos.

### Os 5 finais

| Final | Como chegar |
| ----- | ----------- |
| Dezembro blindado | Nenhum golpe sofrido, dívidas quitadas e janeiro 100% coberto |
| Janeiro garantido | Janeiro 100% coberto |
| No sufoco, mas de pé | Janeiro 50%–99% coberto |
| Caiu no golpe | 2 ou mais golpes sofridos (com janeiro ao menos meio coberto) |
| Janeiro no vermelho | Menos de 50% de janeiro coberto |

### Os 8 golpes (e os 2 eventos legítimos)

| Golpe | Canal | O sinal principal |
| ----- | ----- | ----------------- |
| Falso 13º antecipado | WhatsApp | O 13º cai direto na conta — ninguém manda link para liberar |
| Falsa central do banco | Ligação | Banco nunca pede senha nem código por telefone |
| Loja falsa | Anúncio | Preço muito abaixo do normal + só Pix antecipado |
| Boleto falso de IPVA | WhatsApp | Detran não manda boleto por WhatsApp; o beneficiário é uma pessoa |
| Falso Pix de reembolso | SMS | Banco não avisa reembolso por SMS com link |
| Falso sorteio de Natal | Instagram | Prêmio de verdade não cobra taxa para entregar |
| Falso auxílio do governo | E-mail | Governo não pede dado bancário por e-mail |
| Falso e-mail da Receita | E-mail | Receita não envia boleto, guia ou anexo por e-mail |

Os 2 eventos legítimos (loja conhecida com desconto e amigo pedindo R$ 200 emprestado) ensinam o
outro lado: nem toda mensagem é golpe — e a diferença está nos sinais. A aba **Golpes** do jogo
lista todos os 8 com os sinais explicados.

## O cálculo do 13º (Lei 4.090/1962)

- **Bruto:** 1/12 do salário por mês trabalhado no ano.
- **1ª parcela:** 50% do bruto, paga até 30 de novembro, sem descontos.
- **2ª parcela:** o restante com desconto de INSS e IRRF, paga até 20 de dezembro.
- **INSS:** tabela progressiva mensal vigente em 2026 (7,5% a 14%, teto de contribuição sobre
  R$ 7.786,02).
- **IRRF:** tabela mensal com dedução por faixa + R$ 189,59 por dependente — **simplificada para o
  jogo** (a tabela do IRRF muda com frequência; confira a tabela vigente no site da Receita
  Federal). O jogo ensina a mecânica; não é uma calculadora oficial de imposto.

## De onde vieram os golpes

Os padrões são os golpes de fim de ano noticiados em dezembro de 2026: falso 13º e falsa central
(golpes por telefone/WhatsApp que chegam a qualquer um — inclusive a profissionais de segurança),
lojas falsas de fim de ano, boletos falsos de IPVA/IPTU circulando por WhatsApp (DetranRS/ES,
dez/2026), falsos reembolsos e auxílios. Os valores de perda e de contas são valores de jogo,
ditos como tais no app e neste README.

## Rodar localmente

```bash
npm ci
npm run dev      # desenvolvimento
npm test         # 75 testes (Vitest)
npm run lint     # ESLint
npm run typecheck
npm run build    # build de produção (Vite)
npm run console-check  # console silencioso (A39) — precisa do preview no ar
```

Requer Node ≥ 24.24.0 (baseline A32 — release de segurança de 09/dez/2026).

## Arquitetura

Ver [`docs/architecture.md`](docs/architecture.md). Resumo:

- **Front-end:** React 19 + Vite + TypeScript + Tailwind CSS 4, sem back-end. O jogo é 100% local.
- **Motor:** `src/lib/decimo.ts` (cálculo do 13º), `src/lib/golpes.ts` (catálogo de eventos),
  `src/lib/game.ts` (máquina de estados: 10 turnos, alocação, juros, contas do mês, finais),
  `src/lib/storage.ts` (save validado em localStorage).
- **Dinheiro em centavos (inteiros)** em todo o motor — nunca ponto flutuante em soma de reais.
- **Identidade visual própria:** verde-floresta `#14532D` + dourado `#B45309` + creme `#FFFBEB`
  (clima de fim de ano, sem clichê natalino exagerado). Tipografia: Fraunces (display) + Inter
  (texto), ambas empacotadas localmente — nenhuma dependência externa.

## Segurança

Ver [`SECURITY.md`](SECURITY.md) e [`THREAT-MODEL.md`](THREAT-MODEL.md). Resumo:

- Sem servidor, sem conta, sem dado pessoal: só o progresso fica no `localStorage` do aparelho.
- CSP restritiva via `<meta>` (o Pages não permite header) + frame-buster em JS — nunca
  `frame-ancestors` na meta (baseline A39).
- CI com Gitleaks (histórico completo + trava A51), TruffleHog `--verify`, auditoria de
  dependências bloqueante, Semgrep + CodeQL `security-extended` com SARIF, Trivy, Socket.dev,
  ZAP DAST semanal, OSSF Scorecard, `actions.lock` verificado e zizmor nos workflows.
- Console do navegador totalmente silencioso (0 mensagens), verificado com leitura real do
  console em Chromium headless jogando de verdade — ver `scripts/console-check.mjs`.
- Teste adversário em [`docs/TESTE-ADVERSARIO.md`](docs/TESTE-ADVERSARIO.md) e plano de resposta
  a incidente em [`docs/INCIDENT-RESPONSE.md`](docs/INCIDENT-RESPONSE.md).
- **Canary token (A49):** tripwire de detecção — https://canarytokens.com/terms/feedback/about/zax9r4hot0vksrl5vbs7vvl1g/submit.aspx — se alguém acessar essa URL, um alerta vai para o e-mail de monitoramento do mantenedor.

## Se você recebeu uma mensagem suspeita de verdade

Não clique, não responda, não pague taxa nenhuma. Confira no canal oficial — digitado por você,
nunca pelo link da mensagem. Em caso de prejuízo, registre um boletim de ocorrência e avise o
banco imediatamente.

## Próximos passos / Roadmap

- [ ] Mais golpes de fim de ano (falso boleto de IPTU, falso rastreio de entrega) como eventos extras
- [ ] Modo "janeiro inteiro": estender para 31 dias com a virada do ano
- [ ] Compartilhar o resultado (placar + final) sem expor dado pessoal
- [ ] Versão com áudio dos golpes (ligação da falsa central narrada)
- [ ] Selo CII Best Practices (baseline A18)

## Licença

MIT — ver [`LICENSE`](LICENSE).


Matriz de camadas de testes (baseline A65): [docs/MATRIZ-TESTES.md](docs/MATRIZ-TESTES.md).

## Como usar

```bash
npm ci --ignore-scripts
npm run dev
```

Testes: rode a suíte do repositório antes de qualquer mudança (comando no `package.json`/CI). Contribuição: veja `CONTRIBUTING.md`.
