/**
 * storage.ts — salvamento local do progresso.
 *
 * Só progresso de jogo (nenhum dado pessoal): configuração, estado do jogo
 * e melhor placar. A leitura é validada campo a campo — dado corrompido,
 * de versão antiga ou com tipo errado é descartado e o jogo recomeça do
 * zero, sem quebrar (baseline A9/A10). A escrita nunca quebra o jogo: falha
 * de persistência (modo privado, cota cheia) é engolida em silêncio.
 */

import { calcularFinal, type GameState } from './game';

const CHAVE_JOGO = 'decimo-terceiro:jogo:v1';
const CHAVE_MELHOR = 'decimo-terceiro:melhor-placar:v1';

export interface SaveJogo {
  versao: 1;
  salvoEm: string;
  state: GameState;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isInteiroPositivo(v: unknown): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= 0;
}

/** Valida um estado carregado do localStorage. Devolve null se for inválido. */
export function validarSave(dado: unknown): GameState | null {
  if (!isRecord(dado)) return null;
  if (dado.versao !== 1 || typeof dado.salvoEm !== 'string') return null;
  const s = dado.state;
  if (!isRecord(s)) return null;
  if (s.fase !== 'jogando' && s.fase !== 'fim') return null;
  if (!isRecord(s.config)) return null;
  const cfg = s.config as Record<string, unknown>;
  if (
    !isInteiroPositivo(cfg.salarioMensalCentavos) ||
    typeof cfg.mesesTrabalhados !== 'number' ||
    !Number.isInteger(cfg.mesesTrabalhados) ||
    cfg.mesesTrabalhados < 1 ||
    cfg.mesesTrabalhados > 12 ||
    typeof cfg.dependentes !== 'number' ||
    !Number.isInteger(cfg.dependentes) ||
    cfg.dependentes < 0 ||
    cfg.dependentes > 20
  ) {
    return null;
  }
  if (!isRecord(s.decimo)) return null;
  for (const chave of ['brutoCentavos', 'primeiraParcelaCentavos', 'inssCentavos', 'irrfCentavos', 'segundaParcelaCentavos', 'liquidoCentavos'] as const) {
    if (!isInteiroPositivo((s.decimo as Record<string, unknown>)[chave])) return null;
  }
  if (typeof s.turno !== 'number' || !Number.isInteger(s.turno) || s.turno < 1 || s.turno > 10) return null;
  if (!isInteiroPositivo(s.saldoCentavos)) return null;
  if (!isInteiroPositivo(s.dividasCentavos)) return null;
  if (!isRecord(s.buckets)) return null;
  for (const chave of ['dividas', 'janeiro', 'presentes', 'reserva'] as const) {
    if (!isInteiroPositivo((s.buckets as Record<string, unknown>)[chave])) return null;
  }
  if (typeof s.pontos !== 'number' || !Number.isInteger(s.pontos)) return null;
  if (!Array.isArray(s.deck) || s.deck.length !== 10 || s.deck.some((d) => typeof d !== 'string')) return null;
  if (!Array.isArray(s.historico) || s.historico.length > 10) return null;
  for (const item of s.historico) {
    if (!isRecord(item)) return null;
    if (typeof item.turno !== 'number' || !Number.isInteger(item.turno) || item.turno < 1 || item.turno > 10) return null;
    if (typeof item.eventoId !== 'string' || item.eventoId.length === 0 || item.eventoId.length > 100) return null;
    if (typeof item.correta !== 'boolean') return null;
    if (typeof item.pontosEvento !== 'number' || !Number.isInteger(item.pontosEvento)) return null;
  }
  if (typeof s.eventoResolvido !== 'boolean') return null;
  if (typeof s.segundaParcelaRecebida !== 'boolean') return null;
  if (!isInteiroPositivo(s.emprestimoAReceberCentavos)) return null;
  const state = s as unknown as GameState;
  // O final salvo nunca é confiável (o jogador pode editar o
  // localStorage): se o jogo terminou, o final é RECALCULADO a partir do
  // estado — placar adulterado não vira recorde nem tela de resultado.
  if (state.fase === 'fim') {
    state.final = calcularFinal(state);
  }
  return state;
}

export function carregarJogo(): GameState | null {
  try {
    const raw = window.localStorage.getItem(CHAVE_JOGO);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return validarSave(parsed);
  } catch {
    return null;
  }
}

/** Há um save gravado mas inválido (corrompido/versão antiga)? A UI usa
 * isto para mostrar o estado de erro com recuperação em vez de fingir
 * que nunca houve jogo salvo. */
export function saveCorrompido(): boolean {
  try {
    const raw = window.localStorage.getItem(CHAVE_JOGO);
    if (!raw) return false;
    return carregarJogo() === null;
  } catch {
    return true;
  }
}

export function salvarJogo(state: GameState): void {
  try {
    const save: SaveJogo = { versao: 1, salvoEm: new Date().toISOString(), state };
    window.localStorage.setItem(CHAVE_JOGO, JSON.stringify(save));
  } catch {
    // Falha de persistência nunca quebra o jogo (modo privado, cota cheia).
  }
}

export function apagarJogo(): void {
  try {
    window.localStorage.removeItem(CHAVE_JOGO);
  } catch {
    // Sem persistência, não há o que apagar.
  }
}

export function carregarMelhorPlacar(): number | null {
  try {
    const raw = window.localStorage.getItem(CHAVE_MELHOR);
    if (raw === null) return null;
    const valor = Number(raw);
    return Number.isInteger(valor) && valor >= 0 && valor <= 1000 ? valor : null;
  } catch {
    return null;
  }
}

export function salvarMelhorPlacar(pontos: number): void {
  try {
    const atual = carregarMelhorPlacar();
    if (atual === null || pontos > atual) {
      window.localStorage.setItem(CHAVE_MELHOR, String(Math.max(0, Math.min(1000, Math.round(pontos)))));
    }
  } catch {
    // Falha de persistência nunca quebra o jogo.
  }
}
