# ADR 0001 — Registro de decisões de arquitetura

Status: aceito (2026-12-18, elevação ESP-02).

## Contexto
Decimo-Terceiro — jogo/simulador em pt-BR: o 13º cai na conta e os golpes chegam junto. Decida para onde vai cada real em dezembro (dívidas, contas de janeiro, presentes com teto, reserva) enquanto eventos de golpe surgem — falso 13º, falsa central do banco, loja falsa, boleto falso de IPVA — e aprenda o sinal de cada golpe em linguagem simples. 100% local, offline, sem conta. evolui com auditorias recorrentes de especialistas
(ESP-01–21). Decisão relevante sem registro vira retrabalho e regressão.

## Decisão
Toda decisão estrutural (fronteira de módulo, dependência, formato de
dado, controle de segurança, superfície pública) ganha um ADR numerado
nesta pasta, com contexto, decisão, alternativas e consequência.
Núcleo de regra de negócio fica puro e testável; borda (UI, rede, disco)
depende do núcleo, nunca o contrário (fitness conferida nos testes).

## Consequência
Histórico auditável; revisão de arquitetura compara código × ADR.
