# Teste adversário — Décimo-Terceiro

> Baseline A21: antes do deploy público, um teste adversário tenta QUEBRAR o sistema.
> Data: 2026-12-11. Executor: testes automatizados em `tests/adversarial.test.ts` (13 testes)
> + fuzz leve de 200 jogos aleatórios no mesmo arquivo.
>
> Resultado: **nenhum vetor burlado**. Todos os vetores abaixo foram bloqueados (erro explícito)
> ou degradados com graça (sem crash, sem saldo negativo, sem placar fora de 0–1000).

## 1. Entrada malformada (A9/A10)

| # | Vetor | Resultado |
| - | ----- | --------- |
| 1 | Salário `NaN`, `Infinity`, fração de centavo | Rejeitado com erro explícito (`validarEntradaDecimo`) |
| 2 | Meses 0 / 13 / 12.5, dependentes −1 / 21 | Rejeitado com erro explícito |
| 3 | Alocação `NaN`, `Infinity`, fração de centavo | Rejeitada com erro explícito |
| 4 | Alocação maior que o saldo | Rejeitada ("maior que o saldo") |
| 5 | Alocação negativa | Rejeitada ("maior ou igual a zero") |

## 2. Ordem de operações (máquina de estados)

| # | Vetor | Resultado |
| - | ----- | --------- |
| 6 | Avançar o turno sem resolver o evento | Rejeitado ("Resolva o evento do turno") |
| 7 | Resolver o mesmo evento duas vezes | Rejeitado ("já foi resolvido") |
| 8 | Escolher opção inexistente | Rejeitado ("Opção desconhecida") |
| 9 | Jogar depois do fim (escolha ou avanço) | Rejeitado ("O jogo já terminou") |
| 10 | Baralho corrompido (evento inexistente no turno) | Erro explícito ("Sem evento para o turno") |

## 3. Dinheiro (nunca negativo, nunca some)

| # | Vetor | Resultado |
| - | ----- | --------- |
| 11 | Perda de 10× todo o dinheiro do jogador | Baldes zerados, sem negativar; o que faltou é registrado (`faltouCentavos > 0`) |
| 12 | Pagar a dívida além do saldo devedor | Paga só o que deve (R$ 900); não cria crédito |
| 13 | 4 seeds × sempre a pior escolha | Placar sempre em 0–1000, saldo sempre ≥ 0 |
| 14 | Fuzz: 200 jogos aleatórios (salário, meses, dependentes, seed e escolhas aleatórios) | Todos terminam com final válido, saldo ≥ 0, placar em 0–1000 |
| 15 | `calcularIRRF(Infinity, 0, 0)` — função não-total devolvia `Infinity` (auditoria 11/12, pass 3) | ⚠️ ENCONTRADO E CORRIGIDO — agora devolve 0, com a mesma guarda de `calcularINSS` (entrada não inteira, não finita ou negativa → 0). Regressão em `tests/decimo.test.ts` |

## 4. Persistência hostil (save editado à mão)

| # | Vetor | Resultado |
| - | ----- | --------- |
| 15 | Save com `deck`/`historico`/`buckets`/`decimo` de tipo errado | Descartado (`validarSave` → null) |
| 16 | Save com turno 0 / 11 / 5.5, saldo negativo, pontos não-inteiro | Descartado |
| 17 | Save com versão 2 ou versão `'1'` (string) | Descartado |
| 18 | JSON quebrado no localStorage | `carregarJogo()` → null, sem quebrar |
| 19 | Falha de escrita (cota cheia, modo privado) | Engolida em silêncio — o jogo continua |
| 20 | **Placar final adulterado (99999) no save** | **O final é recalculado a partir do estado** — o valor adulterado não vira recorde nem tela de resultado |

## 5. XSS / injeção (A3/A10)

| # | Vetor | Resultado |
| - | ----- | --------- |
| 21 | `grep` por `dangerouslySetInnerHTML\|innerHTML\|eval(` em `src/` | Vazio — todo texto é renderizado pelo React (escape automático) |
| 22 | Texto de golpe com marcação | Renderizado como texto, nunca como HTML |
| 23 | Sem campo de texto livre no jogo | Não há entrada de usuário que vire HTML, SQL ou comando |

## 6. Conteúdo (o jogo ensina certo?)

| # | Vetor | Resultado |
| - | ----- | --------- |
| 24 | Cálculo do 13º com valor errado | Cada faixa tem o valor exato travado em teste (`tests/decimo.test.ts`) |
| 25 | Golpe com a opção certa errada | Cada golpe tem exatamente 1 opção correta, travada em teste (`tests/golpes.test.ts`) |
| 26 | Jogo impossível de ganhar | Jogo perfeito alcança dezembro blindado (1000 pts); salário mínimo alcança janeiro garantido (`tests/game.test.ts`) |

## 7. Correções aplicadas durante o teste (regra 23)

1. **Compra de presentes sumia da economia** — a opção custava R$ 120 e o dinheiro desaparecia;
   agora é transferido para o balde de presentes (`paraBalde`).
2. **Passo de alocação de R$ 10 strandava centavos** — o jogo perfeito ficava com janeiro em
   99,5% por R$ 8,00 presos no saldo; o passo virou 1 centavo no motor.
3. **Final salvo era confiável demais** — placar adulterado no save seria exibido; agora o final é
   recalculado no load (`validarSave` → `calcularFinal`).
