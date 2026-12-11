import { describe, expect, it } from 'vitest';
import {
  avancarTurno,
  aplicarEscolha,
  calcularFinal,
  contasDoMes,
  contasDoMesTotal,
  criarJogo,
  embaralharDeck,
  eventoDoTurno,
  validarAlocacao,
  BUCKETS_ZERADOS,
  DIVIDA_INICIAL_CENTAVOS,
  JANEIRO_TOTAL_CENTAVOS,
  META_RESERVA_CENTAVOS,
  TOTAL_TURNOS,
  type Buckets,
  type GameState,
} from '../src/lib/game';
import { EVENTOS } from '../src/lib/golpes';

const CONFIG_PADRAO = { salarioMensalCentavos: 320_000, mesesTrabalhados: 12, dependentes: 0 };

function opcaoCorreta(state: GameState) {
  const evento = eventoDoTurno(state);
  return evento.opcoes.find((o) => o.correta) ?? evento.opcoes[0];
}

function opcaoErrada(state: GameState) {
  const evento = eventoDoTurno(state);
  return evento.opcoes.find((o) => !o.correta) ?? evento.opcoes[0];
}

/** Alocador ganancioso: deixa o valor das contas do mês no saldo e divide o resto por prioridade. */
function alocacaoGananciosa(state: GameState): Buckets {
  const disponivel = Math.max(0, state.saldoCentavos - contasDoMes(state));
  let resto = disponivel;
  const alocar = (teto: number): number => {
    const valor = Math.min(resto, Math.max(0, teto));
    const arredondado = Math.floor(valor);
    resto -= arredondado;
    return arredondado;
  };
  return {
    dividas: alocar(state.dividasCentavos),
    janeiro: alocar(JANEIRO_TOTAL_CENTAVOS - state.buckets.janeiro),
    reserva: alocar(META_RESERVA_CENTAVOS - state.buckets.reserva),
    presentes: alocar(Math.round(state.decimo.brutoCentavos * 0.1) - state.buckets.presentes),
  };
}

describe('criarJogo', () => {
  it('saldo inicial = salário de dezembro + 1ª parcela do 13º', () => {
    const jogo = criarJogo(CONFIG_PADRAO, 7);
    expect(jogo.saldoCentavos).toBe(320_000 + 160_000);
    expect(jogo.dividasCentavos).toBe(DIVIDA_INICIAL_CENTAVOS);
    expect(jogo.turno).toBe(1);
    expect(jogo.fase).toBe('jogando');
    expect(jogo.segundaParcelaRecebida).toBe(false);
  });

  it('o baralho tem os 10 eventos, sem repetição, e é determinístico por seed', () => {
    const deck = embaralharDeck(7);
    expect(deck).toHaveLength(10);
    expect(new Set(deck).size).toBe(10);
    expect([...deck].sort()).toEqual([...EVENTOS.map((e) => e.id)].sort());
    expect(embaralharDeck(7)).toEqual(deck);
    expect(embaralharDeck(8)).not.toEqual(deck);
  });

  it('rejeita configuração inválida (salário zero)', () => {
    expect(() => criarJogo({ salarioMensalCentavos: 0, mesesTrabalhados: 12, dependentes: 0 }, 1)).toThrow();
  });
});

describe('contas do mês', () => {
  it('salário R$ 3.200: total do mês = 60% do salário (R$ 1.920)', () => {
    const jogo = criarJogo(CONFIG_PADRAO, 7);
    expect(contasDoMesTotal(jogo)).toBe(192_000);
    expect(contasDoMes(jogo)).toBe(17_280); // turno 1: 19200 × 0,9
    expect(contasDoMes({ ...jogo, turno: 6 })).toBe(23_040); // turno 6: 19200 × 1,2
  });

  it('escala com o salário (mínimo R$ 1.518: R$ 910,80 no mês)', () => {
    const jogo = criarJogo({ salarioMensalCentavos: 151_800, mesesTrabalhados: 12, dependentes: 0 }, 7);
    expect(contasDoMesTotal(jogo)).toBe(91_080);
  });
});

describe('aplicarEscolha', () => {
  it('escolha certa de golpe: +100 pontos, 1 golpe evitado, sem perda', () => {
    let jogo = criarJogo(CONFIG_PADRAO, 7);
    const evento = eventoDoTurno(jogo);
    expect(evento.tipo).toBeDefined();
    jogo = aplicarEscolha(jogo, opcaoCorreta(jogo).id);
    expect(jogo.eventoResolvido).toBe(true);
    expect(jogo.pontos).toBe(100);
    expect(jogo.golpesEvitados).toBe(1);
    expect(jogo.golpesCaidos).toBe(0);
    expect(jogo.escolhaAtual?.sinais.length).toBeGreaterThan(0);
  });

  it('escolha errada de golpe: perda em dinheiro, 1 golpe caído, pontos não negativam', () => {
    let jogo = criarJogo(CONFIG_PADRAO, 7);
    const saldoAntes = jogo.saldoCentavos;
    const errada = opcaoErrada(jogo);
    jogo = aplicarEscolha(jogo, errada.id);
    expect(jogo.golpesCaidos).toBe(1);
    expect(jogo.pontos).toBe(0);
    expect(jogo.saldoCentavos).toBeLessThan(saldoAntes);
    expect(jogo.saldoCentavos).toBeGreaterThanOrEqual(0);
  });

  it('rejeita opção desconhecida e segunda escolha no mesmo turno', () => {
    let jogo = criarJogo(CONFIG_PADRAO, 7);
    expect(() => aplicarEscolha(jogo, 'nao-existe')).toThrow(/desconhecida/);
    jogo = aplicarEscolha(jogo, opcaoCorreta(jogo).id);
    expect(() => aplicarEscolha(jogo, opcaoCorreta(jogo).id)).toThrow(/já foi resolvido/);
  });

  it('empréstimo ao amigo: sai R$ 200 agora e volta no turno seguinte', () => {
    let jogo = criarJogo(CONFIG_PADRAO, 7);
    jogo = { ...jogo, deck: ['amigo-emprestimo', ...jogo.deck.filter((id) => id !== 'amigo-emprestimo')] };
    const saldoAntes = jogo.saldoCentavos;
    jogo = aplicarEscolha(jogo, 'emprestar');
    expect(jogo.emprestimoAReceberCentavos).toBe(20_000);
    expect(jogo.saldoCentavos).toBe(saldoAntes - 20_000);
    jogo = avancarTurno(jogo, { ...BUCKETS_ZERADOS });
    expect(jogo.emprestimoAReceberCentavos).toBe(0);
  });
});

describe('validarAlocacao', () => {
  it('rejeita total maior que o saldo, valor negativo e valor não-inteiro', () => {
    const jogo = criarJogo(CONFIG_PADRAO, 7);
    expect(validarAlocacao(jogo, { ...BUCKETS_ZERADOS, janeiro: jogo.saldoCentavos + 1000 })).toMatch(/maior que o saldo/);
    expect(validarAlocacao(jogo, { ...BUCKETS_ZERADOS, janeiro: -1000 })).toMatch(/maior ou igual a zero/);
    expect(validarAlocacao(jogo, { ...BUCKETS_ZERADOS, janeiro: 150.5 })).toMatch(/inteiro/);
    expect(validarAlocacao(jogo, { ...BUCKETS_ZERADOS, janeiro: 1000 })).toBeNull();
  });
});

describe('avancarTurno', () => {
  it('exige o evento resolvido antes de avançar', () => {
    const jogo = criarJogo(CONFIG_PADRAO, 7);
    expect(() => avancarTurno(jogo, { ...BUCKETS_ZERADOS })).toThrow(/Resolva o evento/);
  });

  it('pagar a dívida zera a dívida e não cobra juros; contas do mês saem do saldo', () => {
    let jogo = criarJogo(CONFIG_PADRAO, 7);
    jogo = aplicarEscolha(jogo, opcaoCorreta(jogo).id);
    const saldoAntes = jogo.saldoCentavos;
    jogo = avancarTurno(jogo, { dividas: 90_000, janeiro: 0, presentes: 0, reserva: 0 });
    expect(jogo.dividasCentavos).toBe(0);
    expect(jogo.turno).toBe(2);
    expect(jogo.saldoCentavos).toBe(saldoAntes - 90_000 - contasDoMes(criarJogo(CONFIG_PADRAO, 7)));
    expect(jogo.historico).toHaveLength(1);
    expect(jogo.historico[0].dividasAposCentavos).toBe(0);
  });

  it('dívida não paga cresce 5% por turno', () => {
    let jogo = criarJogo(CONFIG_PADRAO, 7);
    jogo = aplicarEscolha(jogo, opcaoCorreta(jogo).id);
    jogo = avancarTurno(jogo, { ...BUCKETS_ZERADOS });
    expect(jogo.dividasCentavos).toBe(Math.round(90_000 * 1.05));
  });

  it('contas do mês sem saldo usam os baldes (e o jogo avisa)', () => {
    let jogo = criarJogo(CONFIG_PADRAO, 7);
    jogo = aplicarEscolha(jogo, opcaoCorreta(jogo).id);
    // Aloca todo o saldo em janeiro: as contas do mês terão que sair do balde.
    const tudo = Math.floor(jogo.saldoCentavos / 1000) * 1000;
    jogo = avancarTurno(jogo, { dividas: 0, janeiro: tudo, presentes: 0, reserva: 0 });
    expect(jogo.historico[0].contasUsaramReserva).toBe(true);
    expect(jogo.saldoCentavos).toBe(0);
    expect(jogo.buckets.janeiro).toBeLessThan(tudo);
  });

  it('a 2ª parcela cai no início do turno 10', () => {
    let jogo = criarJogo(CONFIG_PADRAO, 7);
    for (let t = 1; t <= 9; t++) {
      jogo = aplicarEscolha(jogo, opcaoCorreta(jogo).id);
      jogo = avancarTurno(jogo, { ...BUCKETS_ZERADOS });
      if (t < 9) expect(jogo.segundaParcelaRecebida).toBe(false);
    }
    expect(jogo.turno).toBe(10);
    expect(jogo.segundaParcelaRecebida).toBe(true);
  });
});

describe('jogo completo — os 5 finais', () => {
  function jogarTudo(
    escolha: 'correta' | 'errada',
    alocacao: (s: GameState) => Buckets,
  ): GameState {
    let jogo = criarJogo(CONFIG_PADRAO, 7);
    for (let t = 1; t <= TOTAL_TURNOS; t++) {
      const opcao = escolha === 'correta' ? opcaoCorreta(jogo) : opcaoErrada(jogo);
      jogo = aplicarEscolha(jogo, opcao.id);
      jogo = avancarTurno(jogo, alocacao(jogo));
    }
    return jogo;
  }

  it('jogo perfeito: dezembro blindado, 1000 pontos', () => {
    const jogo = jogarTudo('correta', alocacaoGananciosa);
    expect(jogo.fase).toBe('fim');
    expect(jogo.final?.finalId).toBe('dezembro-blindado');
    expect(jogo.final?.pontos).toBe(1000);
    expect(jogo.final?.janeiroCobertura).toBe(1);
    expect(jogo.final?.dividasQuitadas).toBe(true);
    expect(jogo.golpesCaidos).toBe(0);
    expect(jogo.golpesEvitados).toBe(8);
  });

  it('jogo sem alocar nada e caindo em tudo: janeiro no vermelho', () => {
    const jogo = jogarTudo('errada', () => ({ ...BUCKETS_ZERADOS }));
    expect(jogo.fase).toBe('fim');
    expect(jogo.final?.finalId).toBe('janeiro-no-vermelho');
    expect(jogo.final?.janeiroCobertura).toBe(0);
  });

  it('janeiro 100% sem quitar a dívida: janeiro garantido', () => {
    const jogo = jogarTudo('correta', (s) => {
      const disponivel = Math.max(0, s.saldoCentavos - contasDoMes(s));
      const janeiro = Math.min(disponivel, JANEIRO_TOTAL_CENTAVOS - s.buckets.janeiro);
      return { dividas: 0, janeiro: Math.floor(janeiro), presentes: 0, reserva: 0 };
    });
    expect(jogo.final?.finalId).toBe('janeiro-garantido');
    expect(jogo.final?.janeiroCobertura).toBe(1);
    expect(jogo.final?.dividasQuitadas).toBe(false);
  });

  it('janeiro pela metade: no sufoco, mas de pé', () => {
    const jogo = jogarTudo('correta', (s) => {
      const disponivel = Math.max(0, s.saldoCentavos - contasDoMes(s));
      const alvo = 111_000 - s.buckets.janeiro; // 60% de R$ 1.850
      const janeiro = Math.max(0, Math.min(disponivel, alvo));
      return { dividas: 0, janeiro: Math.floor(janeiro), presentes: 0, reserva: 0 };
    });
    expect(jogo.final?.finalId).toBe('no-sufoco');
    expect(jogo.final?.janeiroCobertura).toBeGreaterThanOrEqual(0.5);
    expect(jogo.final?.janeiroCobertura).toBeLessThan(1);
  });

  it('caiu em 2 golpes com janeiro coberto: caiu no golpe', () => {
    let jogo = criarJogo(CONFIG_PADRAO, 7);
    let golpesCaidosAlvo = 0;
    for (let t = 1; t <= TOTAL_TURNOS; t++) {
      const evento = eventoDoTurno(jogo);
      const cair = evento.tipo === 'golpe' && golpesCaidosAlvo < 2;
      const opcao = cair ? opcaoErrada(jogo) : opcaoCorreta(jogo);
      if (cair) golpesCaidosAlvo++;
      jogo = aplicarEscolha(jogo, opcao.id);
      const disponivel = Math.max(0, jogo.saldoCentavos - contasDoMes(jogo));
      const janeiro = Math.min(disponivel, JANEIRO_TOTAL_CENTAVOS - jogo.buckets.janeiro);
      jogo = avancarTurno(jogo, { dividas: 0, janeiro: Math.floor(janeiro), presentes: 0, reserva: 0 });
    }
    expect(jogo.golpesCaidos).toBe(2);
    expect(jogo.final?.finalId).toBe('caiu-no-golpe');
  });

  it('salário mínimo: janeiro garantido é alcançável mesmo sem quitar a dívida', () => {
    let jogo = criarJogo({ salarioMensalCentavos: 151_800, mesesTrabalhados: 12, dependentes: 0 }, 7);
    for (let t = 1; t <= TOTAL_TURNOS; t++) {
      jogo = aplicarEscolha(jogo, opcaoCorreta(jogo).id);
      const disponivel = Math.max(0, jogo.saldoCentavos - contasDoMes(jogo));
      const janeiro = Math.min(disponivel, JANEIRO_TOTAL_CENTAVOS - jogo.buckets.janeiro);
      jogo = avancarTurno(jogo, { dividas: 0, janeiro: Math.floor(janeiro), presentes: 0, reserva: 0 });
    }
    expect(jogo.final?.janeiroCobertura).toBe(1);
    expect(jogo.final?.finalId).toBe('janeiro-garantido');
  });

  it('calcularFinal: placar nunca passa de 1000 nem fica negativo', () => {
    const jogo = jogarTudo('correta', alocacaoGananciosa);
    const final = calcularFinal(jogo);
    expect(final.pontos).toBeLessThanOrEqual(1000);
    expect(final.pontos).toBeGreaterThanOrEqual(0);
    expect(final.pontosMaximo).toBe(1000);
  });
});
