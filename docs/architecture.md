# Arquitetura — Décimo-Terceiro

## 1. Visão geral

Jogo web 100% local (React 19 + Vite + TypeScript + Tailwind CSS 4), sem back-end, sem conta,
sem service worker. O jogador vive 10 dias de dezembro: em cada dia resolve um evento (golpe ou
legítimo) e distribui o dinheiro entre 4 baldes. No fim, 5 finais possíveis.

## 2. Módulos

| Módulo | Responsabilidade |
| ------ | ---------------- |
| `src/lib/decimo.ts` | Cálculo do 13º (Lei 4.090/1962): bruto, 1ª e 2ª parcelas, INSS progressivo, IRRF simplificado. Validação fail-closed da entrada. |
| `src/lib/golpes.ts` | Catálogo de eventos: 8 golpes + 2 legítimos. Cada evento tem canal, mensagem, opções (1 correta), feedback e sinais em linguagem simples. |
| `src/lib/game.ts` | Máquina de estados: 10 turnos, baralho embaralhado (PRNG determinístico), escolha de evento, alocação, juros da dívida, contas do mês em cascata, 2ª parcela no turno 10, cálculo do final. |
| `src/lib/storage.ts` | Save em localStorage com validação campo a campo; o final salvo é recalculado (nunca confiável). |
| `src/lib/format.ts` | Formatação BRL (pt-BR). Dinheiro sempre em centavos (inteiros). |
| `src/App.tsx` | UI: setup, jogo (evento + alocação), resultado, abas Como jogar / Golpes / Finais. |
| `src/main.tsx` | Bootstrap + frame-buster (A7/A39). |
| `scripts/console-check.mjs` | Verificação A39: Chromium headless jogando de verdade, 0 mensagens no console. |

## 3. Decisões

- **Dinheiro em centavos (inteiros).** Nenhuma soma de reais usa ponto flutuante — o erro de
  `0.1 + 0.2` não existe no motor. A formatação é só apresentação.
- **O 13º é extra, não o único dinheiro.** O saldo inicial é o salário de dezembro + a 1ª parcela
  — sem o salário, as contas do mês sozinhas comeriam o 13º inteiro e o jogo seria impossível.
  A 2ª parcela cai no turno 10 (dia 20, o prazo da lei).
- **Contas do mês escalam com o salário (60%).** Valores fixos tornariam o jogo impossível no
  salário mínimo e trivial no salário alto. A variação por turno é determinística (fatores que
  somam 10,0) e o total do mês é sempre 60% do salário.
- **Alocação em centavos (qualquer valor inteiro).** O passo inicial era R$ 10,00 — e o teste do
  jogo perfeito provou que o passo strandava até R$ 9,99 por balde, deixando o final inalcançável
  por centavos. O passo virou 1 centavo no motor; a UI usa botões de R$ 10/R$ 100.
- **Compra de presentes vira balde.** A opção "comprar os presentes" custava R$ 120 e o dinheiro
  sumia da economia. Agora ele é transferido para o balde de presentes (pode passar do teto — o
  final marca "acima do teto").
- **Cascata de pagamento.** Perda de golpe ou conta do mês maior que o saldo consome
  saldo → reserva → janeiro → presentes, e registra o que faltou. O jogo nunca deixa saldo
  negativo e nunca quebra por falta de dinheiro.
- **Final recalculado no load.** O `localStorage` é editável pelo jogador; o final salvo é
  descartado e recalculado a partir do estado. Trapaça local não vira recorde falso.
- **Baralho determinístico por seed.** O embaralhamento usa mulberry32 — o mesmo seed dá a mesma
  ordem (testável); o jogo usa `Date.now()` como seed.
- **Sem dependência externa em runtime.** Fontes empacotadas (Fraunces + Inter via Fontsource),
  sem CDN, sem analytics, sem fetch. A CSP é `default-src 'self'` e o console fica silencioso.

## 4. Economia (salário R$ 3.200, 12 meses)

| Item | Valor |
| ---- | ----- |
| Saldo inicial (salário + 1ª parcela) | R$ 4.800,00 |
| 2ª parcela (turno 10) | R$ 1.265,63 |
| Contas do mês (10 turnos) | R$ 1.920,00 |
| Dívida inicial (cartão, 5%/turno) | R$ 900,00 |
| Contas de janeiro (IPVA + IPTU + material) | R$ 1.850,00 |
| Meta da reserva | R$ 500,00 |
| Teto de presentes (10% do 13º bruto) | R$ 320,00 |
| Placar máximo | 1000 (8×100 golpes + 80 legítimos + 200 de fim) |

## 5. Finais (prioridade)

1. Janeiro < 50% → **Janeiro no vermelho**
2. 2+ golpes sofridos → **Caiu no golpe**
3. Janeiro 50–99% → **No sufoco, mas de pé**
4. Janeiro 100% + 0 golpes + dívidas quitadas → **Dezembro blindado**
5. Senão → **Janeiro garantido**

## 6. Segurança

Ver `THREAT-MODEL.md`. Resumo: CSP via meta + frame-buster; nenhum `dangerouslySetInnerHTML`;
save validado; CI com Gitleaks + trava A51, TruffleHog `--verify`, npm audit, Semgrep + CodeQL
`security-extended`, Trivy, Socket.dev, ZAP DAST, Scorecard, actions.lock + zizmor; console
silencioso verificado com leitura real.
