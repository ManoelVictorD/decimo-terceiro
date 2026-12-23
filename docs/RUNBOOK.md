# Runbook de operação: Décimo-Terceiro

Procedimento de operação derivado do README, dos workflows em
`.github/workflows/` e de `docs/ROLLBACK.md` e `docs/SLO.md` deste
repositório. Sem endpoint, contato ou etapa inventados: o que não
existe aqui não está neste roteiro.

## Escopo

Jogo e simulador web em pt-BR sobre o destino de cada real do 13º salario em dezembro, com eventos de golpe de fim de ano e a explicação do sinal de cada golpe em linguagem simples. Tudo local e offline, sem conta, conforme o README.

## Subida local

- `npm ci --ignore-scripts` e `npm run dev` sobem o desenvolvimento
  Vite; `npm run build` gera o build de produção e `npm run preview`
  serve esse build.
- Verificação: `npm test`, `npm run lint` e `npm run typecheck`;
  `npm run console-check` confere o console silenciosó e precisa do
  preview no ar, conforme o README.

## Publicação

- Push na `main` dispara `.github/workflows/pages.yml` (Deploy GitHub
  Pages), publicando https://manoelvictord.github.io/decimo-terceiro/ .
- Release sai por tag no padrão `v*.*.*`, pelo workflow `release.yml`.

## Saúde e verificação

- `uptime.yml` roda de hora em hora (cron `0 * * * *`) contra o site
  publicado; `docs/SLO.md` fixa orçamento de erro mensal de 1% das
  verificações de uptime.
- Antes de publicar: suite verde, console silenciosó e conferência de
  que erro e estado vazio aparecem em texto e borda, nunca só na cor
  do cartão.

## Incidente

- Explicacao de golpe errada ou conta do 13º divergente: reproduza a rodada do relato, corrija a regra em `src/lib/` com teste e republique pelo fluxo normal; nunca ensine sinal de golpe sem a explicação em linguagem simples que o README promete.
- Registre o que foi observado, o commit em produção e o horário
  antes de corrigir; correção entra pelo fluxo normal, com CI verde,
  nunca por edição direta no artefato publicado.
- Vulnerabilidade ou segredo exposto nunca vai para issue pública:
  siga o canal privado de `SECURITY.md` e o roteiro de
  `INCIDENT-RESPONSE.md` quando ele existir na raiz.

## Rollback

- Identifique a última release ou tag boa em GitHub Releases.
- Restaure o artefato dela (no Pages, redeploy do commit da tag; em
  serviço ou binário, a imagem ou o instalador da release), sem tocar
  dado do usuário, conforme `docs/ROLLBACK.md`.
- Verifique depois da restauração: página ou serviço abrindo, console
  limpo e suíte verde no commit restaurado.
- Registre causa e correção no `CHANGELOG.md` antes de nova release.

## Contatos e papéis

- Mantenedor: conta `ManoelVictorD` no GitHub, dona deste repositório.
- Dúvida de uso e bug: templates de issue do repositório, sem dado
  pessoal nem segredo, conforme `SUPPORT.md`.
- Segurança: somente o relato privado descrito em `SECURITY.md`.
- Não há plantão, telefone nem e-mail de suporte publicados neste
  repositório; não prometa prazo de resposta que não esteja em
  `SUPPORT.md` ou `docs/SLO.md`.
