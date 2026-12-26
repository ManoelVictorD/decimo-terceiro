import { describe, expect, it } from 'vitest';
import {
  avancarTurno,
  aplicarEscolha,
  criarJogo,
  eventoDoTurno,
  BUCKETS_ZERADOS,
  TOTAL_TURNOS,
  type GameState,
} from '../src/lib/game';

// ESP-14 (ISTQB 4.2.4), teste de transição de estado do Décimo-Terceiro.
// Modelo: jogando com evento pendente -> jogando com evento resolvido ->
// turno seguinte com evento pendente -> ... -> fim. Cobertura: 6 de 6
// transições do modelo (resolver, avançar, receber a segunda parcela no
// turno 10, encerrar no turno 10, avançar sem resolver recusado e jogar
// depois do fim recusado).
const CONFIG = { salarioMensalCentavos: 320_000, mesesTrabalhados: 12, dependentes: 0 };

function resolver(state: GameState): GameState {
  const opcao = eventoDoTurno(state).opcoes[0];
  if (!opcao) throw new Error('evento sem opção');
  return aplicarEscolha(state, opcao.id);
}

describe('transições do jogo do 13º (ESP-14)', () => {
  it('pendente -> resolvido -> turno seguinte, até o fim', () => {
    let state = criarJogo(CONFIG, 42);
    expect(state.fase).toBe('jogando');
    expect(state.eventoResolvido).toBe(false);
    for (let turno = 1; turno <= TOTAL_TURNOS; turno += 1) {
      expect(state.turno).toBe(turno);
      state = resolver(state);
      expect(state.eventoResolvido).toBe(true);
      state = avancarTurno(state, { ...BUCKETS_ZERADOS });
      if (turno < TOTAL_TURNOS) {
        expect(state.fase).toBe('jogando');
        expect(state.eventoResolvido).toBe(false);
      }
      if (turno === TOTAL_TURNOS - 1) {
        expect(state.segundaParcelaRecebida).toBe(true);
      }
    }
    expect(state.fase).toBe('fim');
    expect(state.final).not.toBeNull();
    expect(state.historico).toHaveLength(TOTAL_TURNOS);
  });

  it('transições inválidas são recusadas sem mudar o estado', () => {
    const state = criarJogo(CONFIG, 7);
    expect(() => avancarTurno(state, { ...BUCKETS_ZERADOS })).toThrow();
    const resolvido = resolver(state);
    expect(() => aplicarEscolha(resolvido, eventoDoTurno(state).opcoes[0]?.id ?? '')).toThrow();
    let fim = criarJogo(CONFIG, 7);
    for (let turno = 1; turno <= TOTAL_TURNOS; turno += 1) {
      fim = avancarTurno(resolver(fim), { ...BUCKETS_ZERADOS });
    }
    expect(fim.fase).toBe('fim');
    expect(() => avancarTurno(fim, { ...BUCKETS_ZERADOS })).toThrow();
  });
});
