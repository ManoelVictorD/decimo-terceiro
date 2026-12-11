# Política de segurança

## Reportar uma vulnerabilidade

**Não abra uma issue pública** para reportar uma vulnerabilidade de segurança.

Reporte de forma privada em [GitHub Security Advisories](https://github.com/ManoelVictorD/decimo-terceiro/security/advisories/new)
("Report a vulnerability"). Descreva o problema, os passos para reproduzir e,
se possível, o impacto.

## O que acontece depois

1. Confirmamos o recebimento em até 5 dias úteis.
2. Investigamos, corrigimos e publicamos a correção com crédito a quem reportou
   (se desejar).
3. Divulgamos a correção no CHANGELOG e, quando aplicável, em um advisory do
   GitHub.

## Escopo

Este projeto é um jogo web 100% local: não há servidor, conta, nem dado pessoal
trafegando. O escopo de segurança cobre o código do jogo, suas dependências e
o pipeline de CI (incluindo o deploy no GitHub Pages). O modelo de ameaça
completo está em [`THREAT-MODEL.md`](THREAT-MODEL.md).

## Boas práticas para quem joga

- O progresso (configuração, estado do jogo e melhor placar) fica no navegador
  do aparelho (localStorage): limpar os dados do navegador apaga tudo.
- O jogo nunca pede senha, Pix, dado de pagamento ou dado bancário: qualquer
  tela que peça isso não é o Décimo-Terceiro.
- O cálculo do 13º usa a tabela do IRRF simplificada para o jogo: confira a
  tabela vigente no site da Receita Federal antes de tomar qualquer decisão
  real com base nos valores.
- Os golpes do jogo são reais como padrão, mas as mensagens são fictícias:
  nenhuma mensagem do jogo é uma mensagem real que você recebeu.
