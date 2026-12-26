# Privacidade — Décimo-Terceiro

- **Telemetria de terceiros: nenhuma.** Sem analytics, pixel ou fonte
  externa rastreável na demonstração.
- **Dado local fica local.** O que a interface guarda no navegador
  (localStorage/IndexedDB, quando usa) serve só ao funcionamento no
  próprio dispositivo, com expiração e caminho de apagar/exportar na
  própria interface quando há dado do usuário.
- **Minimização:** só o campo necessário à tarefa; nada de CPF, senha
  ou dado sensível em log, URL ou armazenamento em claro.
- **Base legal e finalidade:** execução da tarefa pedida pelo usuário;
  nenhum compartilhamento com terceiros além do serviço que o próprio
  usuário configurar explicitamente.
- **Direitos:** apagar os dados locais do navegador encerra o
  tratamento local; dúvidas pelo canal do SECURITY.md.
## Registro das operações de tratamento (art. 37, ESP-13, 2026-12-26)

Fluxo conferido em `src/lib/storage.ts` e `src/lib/game.ts` nesta data.
O jogo não tem conta, não envia rede e não recebe dado de terceiro.

| Operação | Dados | Finalidade | Base legal | Compartilhamento | Retenção e medidas |
|---|---|---|---|---|---|
| Salvar a partida no navegador | Salário digitado, meses trabalhados, dependentes, turno, baldes e pontos | Retomar o jogo onde parou | Execução da tarefa pedida pelo jogador (art. 7º, V) | Nenhum: fica no `localStorage` do aparelho | Até o jogador apagar o save ou limpar o navegador; save validado por `validarSave` antes de carregar |
| Guardar o melhor placar | Pontuação final, sem nome | Mostrar o recorde local | Execução da tarefa pedida (art. 7º, V) | Nenhum | Até limpar os dados do site; valor saneado ao ler |

Salário e dependentes são números da simulação, digitados pela própria
pessoa e nunca transmitidos. Não há controlador recebendo dado: quem
opera o jogo no aparelho é o próprio titular.
