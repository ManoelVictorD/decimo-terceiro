/**
 * adversarial.test.ts — teste adversário (baseline A21).
 *
 * Tenta QUEBRAR o jogo: entradas malformadas, valores absurdos, estado
 * corrompido, ordem de operações errada. Cada vetor tem o resultado
 * esperado: erro explícito ou degradação graciosa — nunca crash, nunca
 * saldo negativo, nunca placar fora da faixa. O relatório completo está
 * em docs/TESTE-ADVERSARIO.md.
 */
import { describe, expect, it } from 'vitest';
import { calcularDecimoTerceiro } from '../src/lib/decimo';
import {
  avancarTurno,
  aplicarEscolha,
  consumirEmCascata,
  criarJogo,
  eventoDoTurno,
  validarAlocacao,
  BUCKETS_ZERADOS,
  type GameState,
} from '../src/lib/game';
import { validarSave } from '../src/lib/storage';

const CONFIG = { salarioMensalCentavos: 320_000, mesesTrabalhados: 12, dependentes: 0 };

describe('vetores de entrada (A9/A10)', () => {
  it('salário NaN, Infinito e fração de centavo são rejeitados', () => {
    expect(() => calcularDecimoTerceiro({ salarioMensalCentavos: NaN, mesesTrabalhados: 12, dependentes: 0 })).toThrow();
    expect(() => calcularDecimoTerceiro({ salarioMensalCentavos: Infinity, mesesTrabalhados: 12, dependentes: 0 })).toThrow();
    expect(() => calcularDecimoTerceiro({ salarioMensalCentavos: 320_000.5, mesesTrabalhados: 12, dependentes: 0 })).toThrow();
  });

  it('meses e dependentes fora da faixa são rejeitados', () => {
    expect(() => criarJogo({ salarioMensalCentavos: 320_000, mesesTrabalhados: 0, dependentes: 0 }, 1)).toThrow();
    expect(() => criarJogo({ salarioMensalCentavos: 320_000, mesesTrabalhados: 12, dependentes: -1 }, 1)).toThrow();
  });

  it('alocação com NaN, Infinity e fração é rejeitada', () => {
    const jogo = criarJogo(CONFIG, 7);
    expect(validarAlocacao(jogo, { ...BUCKETS_ZERADOS, janeiro: NaN })).not.toBeNull();
    expect(validarAlocacao(jogo, { ...BUCKETS_ZERADOS, janeiro: Infinity })).not.toBeNull();
    expect(validarAlocacao(jogo, { ...BUCKETS_ZERADOS, janeiro: 100.5 })).not.toBeNull();
  });
});

describe('vetores de ordem (máquina de estados)', () => {
  it('avançar sem resolver o evento é rejeitado; resolver duas vezes é rejeitado', () => {
    let jogo = criarJogo(CONFIG, 7);
    expect(() => avancarTurno(jogo, { ...BUCKETS_ZERADOS })).toThrow();
    const evento = eventoDoTurno(jogo);
    jogo = aplicarEscolha(jogo, evento.opcoes[0].id);
    expect(() => aplicarEscolha(jogo, evento.opcoes[0].id)).toThrow();
  });

  it('jogo terminado não aceita mais escolha nem avanço', () => {
    let jogo = criarJogo(CONFIG, 7);
    for (let t = 1; t <= 10; t++) {
      const evento = eventoDoTurno(jogo);
      jogo = aplicarEscolha(jogo, evento.opcoes[0].id);
      jogo = avancarTurno(jogo, { ...BUCKETS_ZERADOS });
    }
    expect(jogo.fase).toBe('fim');
    expect(() => aplicarEscolha(jogo, 'x')).toThrow();
    expect(() => avancarTurno(jogo, { ...BUCKETS_ZERADOS })).toThrow();
  });

  it('eventoDoTurno com baralho corrompido lança erro explícito (não undefined)', () => {
    const jogo = criarJogo(CONFIG, 7);
    const corrompido: GameState = { ...jogo, deck: ['nao-existe', ...jogo.deck.slice(1)] };
    expect(() => eventoDoTurno(corrompido)).toThrow(/Sem evento/);
  });
});

describe('vetores de dinheiro (nunca negativo, nunca some)', () => {
  it('perda maior que todo o dinheiro do jogador zera os baldes sem negativar', () => {
    let jogo = criarJogo(CONFIG, 7);
    // Gasta tudo em janeiro e deixa o saldo em zero.
    jogo = aplicarEscolha(jogo, eventoDoTurno(jogo).opcoes.find((o) => o.correta)?.id ?? '');
    const tudo = jogo.saldoCentavos;
    jogo = avancarTurno(jogo, { dividas: 0, janeiro: tudo, presentes: 0, reserva: 0 });
    // Força uma perda enorme: 10x o dinheiro total do jogador.
    const { state, faltouCentavos } = consumirEmCascata(jogo, 10_000_000);
    expect(state.saldoCentavos).toBe(0);
    expect(state.buckets.janeiro).toBe(0);
    expect(state.buckets.reserva).toBe(0);
    expect(state.buckets.presentes).toBe(0);
    expect(faltouCentavos).toBeGreaterThan(0);
    expect(Object.values(state.buckets).every((v) => v >= 0)).toBe(true);
  });

  it('pagar a dívida além do saldo devedor não cria crédito', () => {
    let jogo = criarJogo(CONFIG, 7);
    jogo = aplicarEscolha(jogo, eventoDoTurno(jogo).opcoes.find((o) => o.correta)?.id ?? '');
    // Aloca R$ 2.000 em dívidas (saldo permite), mas a dívida é só R$ 900.
    jogo = avancarTurno(jogo, { dividas: 200_000, janeiro: 0, presentes: 0, reserva: 0 });
    expect(jogo.dividasCentavos).toBe(0);
    expect(jogo.buckets.dividas).toBe(90_000);
  });

  it('placar nunca sai de 0–1000 em nenhuma sequência de escolhas', () => {
    for (const seed of [1, 7, 42, 99]) {
      let jogo = criarJogo(CONFIG, seed);
      for (let t = 1; t <= 10; t++) {
        const evento = eventoDoTurno(jogo);
        const pior = evento.opcoes.reduce((a, b) => (b.pontos < a.pontos ? b : a));
        jogo = aplicarEscolha(jogo, pior.id);
        jogo = avancarTurno(jogo, { ...BUCKETS_ZERADOS });
      }
      expect(jogo.final?.pontos).toBeGreaterThanOrEqual(0);
      expect(jogo.final?.pontos).toBeLessThanOrEqual(1000);
      expect(jogo.saldoCentavos).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('vetores de persistência (save hostil)', () => {
  it('save com estado de outro formato é descartado', () => {
    const base = criarJogo(CONFIG, 7);
    const hostis: unknown[] = [
      { versao: 1, salvoEm: '', state: { ...base, deck: 'nao-e-array' } },
      { versao: 1, salvoEm: '', state: { ...base, historico: 'nao-e-array' } },
      { versao: 1, salvoEm: '', state: { ...base, buckets: null } },
      { versao: 1, salvoEm: '', state: { ...base, decimo: null } },
      { versao: 1, salvoEm: '', state: { ...base, pontos: 'mil' } },
      { versao: 1, salvoEm: '', state: { ...base, turno: 5.5 } },
      { versao: 1, salvoEm: 123, state: base },
      { versao: '1', salvoEm: '', state: base },
    ];
    for (const hostil of hostis) {
      expect(validarSave(hostil)).toBeNull();
    }
  });

  it('save com placar final adulterado tem o final recalculado (não confia no save)', () => {
    const base = criarJogo(CONFIG, 7);
    const adulterado = {
      versao: 1,
      salvoEm: '',
      state: { ...base, fase: 'fim', final: { finalId: 'dezembro-blindado', pontos: 99999 } },
    };
    const validado = validarSave(adulterado);
    expect(validado).not.toBeNull();
    // O placar adulterado (99999) foi descartado: o final vem do cálculo.
    expect(validado?.final?.pontos).toBeLessThanOrEqual(1000);
    expect(validado?.final?.pontos).toBeGreaterThanOrEqual(0);
  });
});

describe('fuzz leve — 200 jogos aleatórios nunca quebram', () => {
  it('sementes e escolhas aleatórias sempre terminam com final válido', () => {
    let seed = 12345;
    const rand = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    for (let n = 0; n < 200; n++) {
      let jogo = criarJogo(
        {
          salarioMensalCentavos: 151_800 + Math.floor(rand() * 1_000_000),
          mesesTrabalhados: 1 + Math.floor(rand() * 12),
          dependentes: Math.floor(rand() * 6),
        },
        Math.floor(rand() * 1_000_000),
      );
      for (let t = 1; t <= 10; t++) {
        const evento = eventoDoTurno(jogo);
        const opcao = evento.opcoes[Math.floor(rand() * evento.opcoes.length)];
        jogo = aplicarEscolha(jogo, opcao.id);
        const max = jogo.saldoCentavos;
        const janeiro = Math.floor(rand() * (max + 1));
        jogo = avancarTurno(jogo, { dividas: 0, janeiro, presentes: 0, reserva: 0 });
      }
      expect(jogo.fase).toBe('fim');
      expect(jogo.final).not.toBeNull();
      expect(['dezembro-blindado', 'janeiro-garantido', 'no-sufoco', 'caiu-no-golpe', 'janeiro-no-vermelho']).toContain(
        jogo.final?.finalId,
      );
      expect(jogo.saldoCentavos).toBeGreaterThanOrEqual(0);
      expect(jogo.final?.pontos).toBeGreaterThanOrEqual(0);
      expect(jogo.final?.pontos).toBeLessThanOrEqual(1000);
    }
  });
});
