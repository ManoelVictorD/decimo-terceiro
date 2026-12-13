# Modelo de ameaça — Décimo-Terceiro

> Jogo web 100% local (React + Vite), sem servidor, sem conta, sem
> pagamento, sem service worker. A baseline aplicada é a seção 1 (todos os
> projetos) + seção 3 (sites estáticos / jogo single-player local) do
> documento `seguranca-baseline-projetos.md`. Itens da seção 2
> (back-end/dados de usuários) não se aplicam — não há back-end nem dado de
> usuário fora do aparelho — ver §6.

## 1. O que o jogo é — e o que ele não é

- **É:** um simulador educativo de gestão do 13º em dezembro. O jogador decide para onde vai cada
  real (dívidas, contas de janeiro, presentes com teto, reserva) enquanto 8 golpes reais de fim de
  ano tentam levar o dinheiro — e aprende o sinal de cada golpe em linguagem simples.
- **Não é:** calculadora oficial de imposto, consultoria financeira, nem fonte de valor de IPVA/
  IPTU: o IRRF é simplificado, os valores de janeiro são do cenário do jogo e os valores de perda
  dos golpes são valores de jogo — tudo dito como tal no README e no rodapé do app.
- **Dado que o jogo toca:** só o progresso do jogador (configuração, estado do jogo, melhor
  placar), no `localStorage` do aparelho. Nenhum dado pessoal.

## 2. Ativos (o que precisa ser protegido)

| Ativo | Onde vive | Impacto se comprometido |
| ----- | --------- | ----------------------- |
| Progresso do jogador | localStorage, só no aparelho | Perda do progresso (baixo impacto — é dado de jogo, não pessoal) |
| Cálculo do 13º | `src/lib/decimo.ts` | Valor errado ensinado como certo → jogador aprende a conta errada. Por isso cada faixa tem o valor exato travado em teste |
| Catálogo de golpes | `src/lib/golpes.ts` | Sinal errado ou golpe com a escolha certa errada → jogador aprende a cair no golpe. Por isso cada golpe tem exatamente 1 opção correta, travada em teste |
| Regras do jogo | `src/lib/game.ts` | Final errado, placar fora da faixa ou dinheiro negativo → jogo quebrado. Por isso o fuzz de 200 jogos aleatórios nunca quebra |
| Código e pipeline (CI/Pages) | GitHub | Código adulterado no build ou no deploy atinge todos os jogadores do Pages |

## 3. Atores de ameaça

| Ator | Motivação | Capacidade |
| ---- | --------- | ---------- |
| Jogador que edita o progresso | Ganhar pontos sem jogar | Alta no próprio aparelho — e irrelevante: o progresso é só dele, não há ranking nem competição |
| Atacante de supply-chain | Comprometer dependência ou Action e adulterar o build no Pages | Alta — é o vetor principal de um site estático (ver §4.4) |
| Site malicioso que emoldura o jogo (clickjacking) | Fazer o usuário interagir com o jogo sem perceber | Média — compensado pelo frame-buster (§4.3) |
| Quem tem acesso físico ao aparelho | Ler ou apagar o progresso | Fora do modelo: o jogo não promete proteger dado de quem tem o aparelho desbloqueado (§7) |

## 4. Vetores e controles

### 4.1 Dado hostil no progresso salvo (corrupção de localStorage)

- **Vetor:** `localStorage` editado à mão, corrompido ou de versão antiga;
  `localStorage` indisponível (modo privado, cota cheia).
- **Controles:**
  - Leitura validada (`src/lib/storage.ts`): versão, tipos, faixas e formato
    de chave conferidos; qualquer valor fora do formato é descartado e o
    jogo volta ao setup, sem quebrar.
  - O final salvo **nunca é confiável**: se o jogo terminou, o final é
    recalculado a partir do estado (`calcularFinal`) — placar adulterado no
    save não vira recorde nem tela de resultado.
  - Escrita em `try/catch`: falha de persistência nunca quebra o jogo.
  - `salvarMelhorPlacar` nunca regride o melhor resultado e valida a faixa 0–1000.
- **Verificação:** `tests/storage.test.ts` (save corrompido + falha de escrita +
  placar adulterado), `docs/TESTE-ADVERSARIO.md`.

### 4.2 Cálculo ou regra errada (integridade do conteúdo)

- **Vetor:** faixa de INSS/IRRF errada, final com a prioridade errada, evento
  com a opção certa errada, economia que não fecha (jogo impossível de ganhar).
- **Controles:**
  - Cada valor do cálculo do 13º tem o valor exato travado em teste
    (`tests/decimo.test.ts`: R$ 3.200, mínimo, 6 meses, 1 mês, R$ 12.000).
  - Cada golpe tem exatamente 1 opção correta, com sinais em linguagem simples
    e sem termo técnico sem explicação (`tests/golpes.test.ts`).
  - Os 5 finais são alcançáveis e testados de ponta a ponta, inclusive o
    jogo perfeito (dezembro blindado, 1000 pontos) e o salário mínimo
    (janeiro garantido alcançável) — `tests/game.test.ts`.
  - Fuzz de 200 jogos aleatórios: nenhum quebra, nenhum saldo negativo,
    nenhum placar fora de 0–1000 (`tests/adversarial.test.ts`).
- **Verificação:** `tests/decimo.test.ts` + `tests/golpes.test.ts` +
  `tests/game.test.ts` + `tests/adversarial.test.ts`.

### 4.3 Framing / clickjacking (baseline A7 + A39)

- **Vetor:** o jogo emoldurado num iframe de site malicioso.
- **Controles:**
  - `frame-ancestors` **não** vai para a `<meta>` CSP (só vale por header
    e o navegador emite mensagem no console — A39).
  - Compensação real: frame-buster em `src/main.tsx` (sai do iframe; falha
    silenciosa se a origem for cruzada — sem mensagem no console).
- **Verificação:** console silencioso (A39); `grep frame-ancestors
  index.html` retorna vazio.

### 4.4 Cadeia de suprimentos (dependências e Actions)

- **Vetor:** dependência vulnerável ou maliciosa (MAL-*), Action
  comprometida, tag movida.
- **Controles:**
  - `npm audit --audit-level=high` bloqueante no CI; `npm ci` (lockfile)
    no CI, nunca `npm install` sem lockfile.
  - Checagem A36: lockfile sem as versões comprometidas conhecidas
    (ChainDrop/Shai-Hulud: `flat-cache@6.1.24`, `file-entry-cache@11.1.6/
    11.1.7`, `keyv@6.0.0`, `cacheable-request@13.0.20`, entre outras;
    `crypt-validater`, `regex-linter@12.0.0`, `connect-express-redis@1.0.1`,
    `lane-m-snackager-clean`, `@mistral_ai/common`, `@atomesus-ai/common`).
  - Nenhuma dependência por URL git ou tarball crua.
  - Dependabot alerts + security updates (A4); SAST Semgrep + CodeQL
    `security-extended` com SARIF (A3/A19); Trivy fs (A2); Socket.dev (A47).
  - Actions fixadas por SHA (A17) + `.github/workflows/actions.lock`
    verificado no CI (A34); zizmor nos workflows; `permissions:` mínimas
    (A23); sem `pull_request_target`; `persist-credentials: false`.
- **Verificação:** CI verde; `grep` no lockfile pelas versões
  comprometidas; `docs/TESTE-ADVERSARIO.md` §26.

### 4.5 Segredos no código

- **Vetor:** token ou chave commitado.
- **Controles:** o projeto **não tem segredo nenhum** (nenhuma chave de API,
  nenhum token). Gitleaks bloqueante no CI com `fetch-depth: 0` + trava A51
  (o workflow reprova se o `.gitleaks.toml` existir sem
  `[extend] useDefault = true`); TruffleHog `--verify` (A42); secret
  scanning + push protection habilitados no repositório; pre-commit com
  Gitleaks (A45).
- **Verificação:** jobs `gitleaks` e `trufflehog` verdes;
  `GET /repos/.../decimo-terceiro` → `security_and_analysis`.

### 4.6 XSS via conteúdo do jogo

- **Vetor:** texto de golpe ou de feedback renderizado como HTML.
- **Controles:** nenhum `dangerouslySetInnerHTML`, `innerHTML` ou `eval(`
  em `src/` — todo texto é renderizado pelo React (escape automático). Os
  textos dos golpes são dados estáticos versionados, não entrada de usuário
  (o jogo não tem nenhum campo de texto livre).
- **Verificação:** `grep` por `dangerouslySetInnerHTML|innerHTML|eval(`
  em `src/` retorna vazio; Semgrep + CodeQL no CI.

### 4.7 DAST do site publicado (A43)

- **Vetor:** o que está de fato no ar — headers, erro que vaza informação,
  redirect aberto — que a análise estática não vê.
- **Controles:** workflow `zap.yml` (OWASP ZAP baseline) contra a URL do
  Pages em todo push no main e semanalmente; o job falha em finding HIGH.
- **Verificação:** run do workflow `ZAP DAST` verde, 0 HIGH no relatório.

## 5. Mapa OWASP Top 10:2025 (baseline A30)

| Categoria | Aplica? | Estado |
| --------- | ------- | ------ |
| A01 Broken Access Control | Não — sem login, sem multiusuário | N/A (§6) |
| A02 Security Misconfiguration | Sim — CSP, CI | CSP restrita; sem header próprio (Pages); frame-buster |
| A03 Software Supply Chain Failures | Sim — dependências e Actions | A2/A4/A16/A17/A34/A36 (ver §4.4) |
| A04 Cryptographic Failures | Não — sem dado em trânsito nem em repouso fora do aparelho | N/A (§6) |
| A05 Injection | Parcial — sem entrada livre de texto | Sem campo de texto; escape do React (§4.6) |
| A06 Insecure Design | Sim — o conteúdo é o produto | Cálculo travado em teste, finais testados, fuzz (§4.2) |
| A07 Authentication Failures | Não — sem autenticação | N/A (§6) |
| A08 Software or Data Integrity Failures | Sim — build | SHA pins, actions.lock, SBOM (A25) |
| A09 Security Logging and Alerting Failures | Parcial — sem servidor | Uptime monitorado (A28); sem log de usuário (por desenho) |
| A10 Mishandling of Exceptional Conditions | Sim — dado inconsistente | Fail-closed: save corrompido descartado, entrada inválida rejeitada com motivo, perda maior que o dinheiro zerada sem negativar, nunca crash |

**Fail-closed (A10):** erro em validação, em cálculo ou no armazenamento local resulta em
negação/degradação — nunca em valor aceito com dado inválido nem em crash.

## 6. Itens da baseline que NÃO se aplicam (seção 3)

- **Seção 2 (B1–B16, B18–B31):** não há back-end, banco remoto, conta,
  pagamento, upload, sessão nem webhook. Não há o que autenticar,
  autorizar por RLS, criptografar em repouso remoto ou limitar por rate
  limiting de servidor.
- **A7 (headers de servidor):** o GitHub Pages não permite cabeçalho
  customizado — compensado com CSP via `<meta>` + frame-buster (nenhuma
  dependência externa — nada a assinar com SRI).
- **A20 (timeout/limite de payload):** sem servidor; o jogo não recebe
  payload.
- **A24 (container):** sem Docker.
- **A27 (domínio):** o jogo não tem domínio próprio (usa `*.github.io`).
- **A29 (PWA/service worker):** o jogo **não tem service worker** — não há
  o que cachear além do shell servido pelo Pages, e nenhum dado de usuário
  em cache.
- **A31/A37 (Supabase/RLS):** sem Supabase.
- **A33 (descompactação):** o jogo não extrai arquivo.
- **A38 (acesso remoto):** item de estação de trabalho, não do repositório.
- **A46 (fuzzing):** o jogo não processa arquivo nem protocolo — a entrada
  não confiável é o save local, coberto pelo fuzz leve de 200 jogos
  aleatórios + testes adversariais (`tests/adversarial.test.ts`).
- **A48 (modelos de ML):** o jogo não carrega modelo nenhum.

## 7. Riscos residuais aceitos

- **Acesso físico ao aparelho:** quem tem o aparelho desbloqueado lê ou
  apaga o progresso (localStorage). O jogo não promete proteger dado de
  quem tem o aparelho — e o dado é só progresso de jogo, não pessoal.
- **Trapaça local:** o jogador pode editar o próprio progresso no
  DevTools. Sem ranking e sem competição, o impacto é zero para os outros
  jogadores — e o jogo não afirma que o progresso é à prova de edição
  (o final é recalculado, mas o estado em si pode ser editado).
- **Conteúdo educativo simplificado:** a tabela do IRRF é simplificada, os
  valores de janeiro são do cenário e as perdas dos golpes são valores de
  jogo — tudo declarado no README e no rodapé do app. O jogo ensina o
  sinal do golpe, não o valor exato do imposto.
- **Canary tokens (A49):** PLANTADA 11/12 — URL: https://canarytokens.com/terms/feedback/about/zax9r4hot0vksrl5vbs7vvl1g/submit.aspx, alerta para victorduarterabelo@gmail.com (tipo URL, nunca credencial).

## 8. Plano de resposta a incidente (baseline A26)

Ver [`docs/INCIDENT-RESPONSE.md`](docs/INCIDENT-RESPONSE.md): quem age
(Manoel Victor Duarte), contenção por cenário, prazos (crítico em até 24 h),
comunicação e registro (post-mortem no §10 deste documento).

## 9. Exceções registradas

**Nenhuma.** Registrar exceção não é cumprir (redefinição do Manoel,
2026-12-08): todo item obrigatório da baseline está aplicado; o que não se
aplica está no §6 com o motivo.

## 10. Histórico de auditoria

- **2026-12-11 — v1.0.0 (publicação):** build + 75 testes verdes; baseline
  verificada item a item (seção 1 + seção 3); console totalmente silencioso
  por leitura real com Playwright headless (0 mensagens, jogando de verdade);
  teste adversário em `docs/TESTE-ADVERSARIO.md` sem vetor burlado.

## Cobertura por catálogo de ameaças (A57–A64) — 13/12/2026

Fechamento da auditoria integral: cobertura declarada **por catálogo e por
superfície**, nunca absoluta. Catálogos: OWASP Top10 2025/ASVS 5/API 2023/
LLM+Agentic 2026/MCP, MITRE ATT&CK/ATLAS, CWE Top25 2025, NIST CSF2/SSDF/
AI RMF, CIS v8.1, CISA KEV, STRIDE/LINDDUN, SLSA v1.2, LGPD/ANPD.
Superfície deste repo: web.
Nível ASVS (A58): L1 aplicável (estático/sem login). Achado mapeia ASVS+OWASP+CWE.
Evidência automatizada presente: Gitleaks+TruffleHog `--results=verified,unknown` (action injeta `--fail`; repetir a flag quebra o CLI — provado em log 13/12); SBOM CycloneDX em CI; ZAP baseline agendado; fuzz em CI; uptime horário Pages (A28); console silencioso A39 em CI.
KEV∩inventário (A60): catálogo CISA KEV 2026.12.11 (11/12/2026) × alertas
Dependabot abertos = **0 matches** em 13/12/2026 (alertas abertos: 0).
SLSA (A61): sem release pública binária: N/A registrado (A61); SBOM em CI cobre o inventário. LLM/agente (A59): sem LLM/agente/MCP neste repo: linhas 14–17/36–37 N/A por superfície (A59).
Humano (A63): callback em número conhecido + dupla aprovação para mudança
sensível; voz/vídeo/rosto não autenticam. Resposta (A64): plano em
`INCIDENT-RESPONSE.md`; tabletop simulado registrado em 13/12/2026,
próximo trimestral até 2027-03-13; restore drill onde houver dados
persistentes (ver exceções/gatilhos neste documento, se houver).
Toda vulnerabilidade, ainda que improvável, entra na matriz ou é N/A por
superfície inexistente — probabilidade baixa nunca exclui ameaça.

| # | Ameaça (catálogo) | Aplicação | Prevenção/detecção/teste/evidência ou motivo do N/A |
|---|---|---|---|
| 1 | Broken Access Control/IDOR/BOLA | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 2 | Misconfiguration/headers/CSP | aplicável | controles da baseline + evidência em CI (ver acima) |
| 3 | Supply chain/pacote malicioso | aplicável | controles da baseline + evidência em CI (ver acima) |
| 4 | Injection | N/A | superfície inexistente neste repo (backend/ia/mcp) — nunca por improbabilidade |
| 5 | XSS | aplicável | controles da baseline + evidência em CI (ver acima) |
| 6 | SSRF | N/A | superfície inexistente neste repo (backend/mcp) — nunca por improbabilidade |
| 7 | Auth quebrada/credential stuffing | N/A | superfície inexistente neste repo (auth) — nunca por improbabilidade |
| 8 | Phishing/deepfake IA (humano) | aplicável | controles da baseline + evidência em CI (ver acima) |
| 9 | Segredo vazado | aplicável | controles da baseline + evidência em CI (ver acima) |
| 10 | Crypto fraca/JWT | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 11 | Desserialização/upload/path traversal | N/A | superfície inexistente neste repo (backend/desktop/mcp) — nunca por improbabilidade |
| 12 | XXE/zip-slip | N/A | superfície inexistente neste repo (backend/desktop) — nunca por improbabilidade |
| 13 | Rate limit/custo/DoS | N/A | superfície inexistente neste repo (backend/ia/mcp) — nunca por improbabilidade |
| 14 | Prompt injection | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 15 | Excessive agency/tool misuse MCP | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 16 | Tool poisoning/memória/RAG | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 17 | Vazamento prompt/PII em LLM | N/A | superfície inexistente neste repo (ia/mcp) — nunca por improbabilidade |
| 18 | Modelo ML malicioso/pickle | N/A | superfície inexistente neste repo (ia/ml) — nunca por improbabilidade |
| 19 | CI/CD poisoning/PPE | aplicável | controles da baseline + evidência em CI (ver acima) |
| 20 | Conta bot/GitHub roubada | aplicável | controles da baseline + evidência em CI (ver acima) |
| 21 | KEV sem patch | aplicável | controles da baseline + evidência em CI (ver acima) |
| 22 | Container/K8s privilegiado | N/A | superfície inexistente neste repo (docker/k8s) — nunca por improbabilidade |
| 23 | Cloud IAM/rede exposta | N/A | superfície inexistente neste repo (cloud/k8s) — nunca por improbabilidade |
| 24 | IoT credencial/OTA/debug | N/A | superfície inexistente neste repo (iot) — nunca por improbabilidade |
| 25 | Mobile storage/pinning | N/A | superfície inexistente neste repo (mobile) — nunca por improbabilidade |
| 26 | Desktop auto-update/segredo binário | N/A | superfície inexistente neste repo (desktop) — nunca por improbabilidade |
| 27 | Insider/offboarding | aplicável | controles da baseline + evidência em CI (ver acima) |
| 28 | Físico: tela/dispositivo | aplicável | controles da baseline + evidência em CI (ver acima) |
| 29 | Privacidade/LGPD/RIPD | N/A | superfície inexistente neste repo (auth/backend/dados) — nunca por improbabilidade |
| 30 | Webhook replay/pagamento | N/A | superfície inexistente neste repo (pagamento) — nunca por improbabilidade |
| 31 | Race/TOCTOU | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 32 | DNS takeover/email spoof | aplicável | controles da baseline + evidência em CI (ver acima) |
| 33 | Localhost/dev server exposto | aplicável | controles da baseline + evidência em CI (ver acima) |
| 34 | Extensão editor/navegador maliciosa | aplicável | controles da baseline + evidência em CI (ver acima) |
| 35 | Malware que chama LLM/agente atacante | aplicável | controles da baseline + evidência em CI (ver acima) |
| 36 | Data poisoning/backdoor | N/A | superfície inexistente neste repo (ia/ml) — nunca por improbabilidade |
| 37 | Roubo de modelo/inferência | N/A | superfície inexistente neste repo (ia) — nunca por improbabilidade |
| 38 | Backup/ransomware/restore | N/A | superfície inexistente neste repo (backend/dados) — nunca por improbabilidade |
| 39 | Log forjado/ausente | N/A | superfície inexistente neste repo (auth/backend) — nunca por improbabilidade |
| 40 | Licença/acessibilidade/performance | aplicável | controles da baseline + evidência em CI (ver acima) |
