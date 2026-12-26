# SLO e recuperação — Décimo-Terceiro

- **Objetivo:** demonstração/serviço disponível e íntegro; orçamento
  de erro mensal de 1% das verificações de uptime (quando há uptime).
- **Detecção:** workflow de uptime/console do CI; falha abre alerta e
  só fecha com recuperação verificada, nunca por silêncio.
- **Recuperação:** rollback pela release anterior (docs/ROLLBACK.md);
  dado local do usuário não é tocado pela recuperação.
- **Revisão:** SLO e orçamento revistos a cada rotação de especialistas.
## Política de orçamento de erro (ESP-10, 2026-12-26)

O serviço medido aqui é a página do jogo no GitHub Pages e a conta do
13º que ela entrega: se a página abre mas o cálculo de INSS ou IRRF sai
errado, o erro conta igual a queda, porque o jogador aprende número
falso. SLO: 99% das verificações semanais de disponibilidade e da suíte
de cálculo verdes em janela móvel de 28 dias, o que deixa orçamento de
1% para falha. Quem apura é o mantenedor, lendo os workflows de uptime
e de CI toda segunda-feira e registrando o consumo neste arquivo.

Se o orçamento estourar, param as mudanças de conteúdo e de visual:
nenhum evento de golpe novo, nenhum ajuste de balde, nenhuma troca de
arte entra até a janela voltar para dentro do orçamento. Só passam
correção urgente nomeada (cálculo errado, página fora do ar, save que
não carrega) e correção de segurança. A decisão de retomar é do
mantenedor, com o consumo recalculado e anotado aqui, nunca por
silêncio do monitor.
