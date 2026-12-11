/**
 * game.ts — a máquina de estados do jogo.
 *
 * 10 turnos = 10 "dias" de dezembro (cada turno cobre 2 dias). O saldo
 * inicial é o salário de dezembro + a 1ª parcela do 13º (paga até 30/nov);
 * a 2ª parcela cai no início do turno 10 (dia 20 de dezembro, o prazo da
 * lei). As contas fixas do mês somam 60% do salário, divididas nos 10
 * turnos — escalar com o salário mantém o jogo jogável em qualquer faixa
 * de renda.
 *
 * Cada turno tem 3 passos: (1) o evento do dia (golpe ou evento legítimo),
 * (2) a alocação do dinheiro entre dívidas / contas de janeiro / presentes /
 * reserva, (3) o avanço — que paga as contas do mês, aplica os juros da
 * dívida e, no fim, calcula o final.
 *
 * Todo dinheiro em centavos (inteiros). Nenhum saldo fica negativo: perda
 * ou conta maior que o dinheiro disponível consome os baldes em cascata
 * (saldo → reserva → janeiro → presentes) e o que faltar é registrado como
 * perda não coberta — o jogo nunca quebra por falta de dinheiro (A10).
 */

import { calcularDecimoTerceiro, type DecimoEntrada, type DecimoResultado } from './decimo';
import { EVENTOS, type EventoJogo, type OpcaoEvento } from './golpes';

export const TOTAL_TURNOS = 10;
export const DIVIDA_INICIAL_CENTAVOS = 90_000; // R$ 900,00 no cartão
export const JUROS_DIVIDA_POR_TURNO = 0.05; // 5% por turno sobre o saldo devedor
export const JANEIRO_TOTAL_CENTAVOS = 185_000; // IPVA 780 + IPTU 420 + material 650
export const JANEIRO_ITENS = [
  { nome: 'IPVA', valorCentavos: 78_000 },
  { nome: 'IPTU', valorCentavos: 42_000 },
  { nome: 'Material escolar', valorCentavos: 65_000 },
];
export const META_RESERVA_CENTAVOS = 50_000; // R$ 500,00
export const TETO_PRESENTES_FRACAO = 0.1; // 10% do 13º bruto
export const PASSO_ALOCACAO_CENTAVOS = 1; // alocação em centavos (qualquer valor inteiro)

/**
 * Contas fixas do mês: 60% do salário mensal, divididas em 10 turnos com
 * variação determinística (os fatores somam 10,0 — o total do mês é sempre
 * 60% do salário). Escalar com o salário mantém o jogo jogável em qualquer
 * faixa de renda: as contas acompanham o que a pessoa ganha.
 */
export const FATORES_CONTAS_DO_MES: number[] = [0.9, 1.1, 0.9, 1.1, 0.9, 1.2, 0.9, 1.1, 0.9, 1.0];
export const FRACAO_CONTAS_DO_MES = 0.6;

export interface Buckets {
  dividas: number;
  janeiro: number;
  presentes: number;
  reserva: number;
}

export const BUCKETS_ZERADOS: Buckets = { dividas: 0, janeiro: 0, presentes: 0, reserva: 0 };

export interface EscolhaResolvida {
  eventoId: string;
  opcaoId: string;
  correta: boolean;
  feedback: string;
  sinais: string[];
  dinheiroCentavos: number;
  pontos: number;
}

export interface TurnoRegistro {
  turno: number;
  eventoId: string;
  escolhaId: string;
  correta: boolean;
  dinheiroEventoCentavos: number;
  pontosEvento: number;
  alocacao: Buckets;
  contasDoMesCentavos: number;
  contasUsaramReserva: boolean;
  dividasAposCentavos: number;
  saldoAposCentavos: number;
}

export interface FinalResultado {
  finalId: string;
  titulo: string;
  descricao: string;
  pontos: number;
  pontosMaximo: number;
  janeiroCobertura: number;
  dividasQuitadas: boolean;
  reservaOk: boolean;
  presentesDentroDoTeto: boolean;
  golpesEvitados: number;
  golpesCaidos: number;
  saldoFinalCentavos: number;
}

export interface GameState {
  fase: 'jogando' | 'fim';
  config: DecimoEntrada;
  decimo: DecimoResultado;
  turno: number;
  saldoCentavos: number;
  dividasCentavos: number;
  buckets: Buckets;
  pontos: number;
  golpesEvitados: number;
  golpesCaidos: number;
  deck: string[];
  eventoResolvido: boolean;
  escolhaAtual: EscolhaResolvida | null;
  historico: TurnoRegistro[];
  segundaParcelaRecebida: boolean;
  emprestimoAReceberCentavos: number;
  final: FinalResultado | null;
}

export const FINAIS: Array<{ id: string; titulo: string; descricao: string; comoChegar: string }> = [
  {
    id: 'dezembro-blindado',
    titulo: 'Dezembro blindado',
    descricao:
      'Você não caiu em nenhum golpe, quitou as dívidas e janeiro está 100% coberto. O 13º trabalhou para você — e não para o golpista.',
    comoChegar: 'Não cair em nenhum golpe, quitar as dívidas e cobrir 100% das contas de janeiro.',
  },
  {
    id: 'janeiro-garantido',
    titulo: 'Janeiro garantido',
    descricao:
      'Janeiro está coberto: IPVA, IPTU e material escolar já têm dinheiro guardado. Faltou pouco para o blindado — revise onde o dinheiro escapou.',
    comoChegar: 'Cobrir 100% das contas de janeiro.',
  },
  {
    id: 'no-sufoco',
    titulo: 'No sufoco, mas de pé',
    descricao:
      'Janeiro está pela metade: parte das contas tem dinheiro, parte não. Vai dar para negociar — mas o começo do ano vai ser apertado.',
    comoChegar: 'Cobrir de 50% a 99% das contas de janeiro.',
  },
  {
    id: 'caiu-no-golpe',
    titulo: 'Caiu no golpe',
    descricao:
      'Dois ou mais golpes tiraram dinheiro que fazia falta. O prejuízo não é só o valor: é o janeiro que ficou descoberto por causa dele.',
    comoChegar: 'Cair em 2 ou mais golpes (com janeiro ao menos meio coberto).',
  },
  {
    id: 'janeiro-no-vermelho',
    titulo: 'Janeiro no vermelho',
    descricao:
      'Menos da metade de janeiro está coberta. IPVA, IPTU e material escolar chegam sem reserva — e o ano começa com dívida nova.',
    comoChegar: 'Cobrir menos de 50% das contas de janeiro.',
  },
];

/** PRNG determinístico (mulberry32) — o baralho é embaralhável e testável. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function embaralharDeck(seed: number): string[] {
  const ids = EVENTOS.map((e) => e.id);
  const rand = mulberry32(seed);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}

export function criarJogo(config: DecimoEntrada, seed: number = Date.now()): GameState {
  const decimo = calcularDecimoTerceiro(config);
  // Saldo inicial: salário de dezembro + 1ª parcela do 13º (paga até 30/nov).
  // O 13º é extra — o salário do mês também entra na conta em dezembro.
  return {
    fase: 'jogando',
    config,
    decimo,
    turno: 1,
    saldoCentavos: decimo.primeiraParcelaCentavos + config.salarioMensalCentavos,
    dividasCentavos: DIVIDA_INICIAL_CENTAVOS,
    buckets: { ...BUCKETS_ZERADOS },
    pontos: 0,
    golpesEvitados: 0,
    golpesCaidos: 0,
    deck: embaralharDeck(seed),
    eventoResolvido: false,
    escolhaAtual: null,
    historico: [],
    segundaParcelaRecebida: false,
    emprestimoAReceberCentavos: 0,
    final: null,
  };
}

export function eventoDoTurno(state: GameState): EventoJogo {
  const evento = EVENTOS.find((e) => e.id === state.deck[state.turno - 1]);
  if (!evento) throw new Error(`Sem evento para o turno ${state.turno}.`);
  return evento;
}

export function tetoPresentesCentavos(state: GameState): number {
  return Math.round(state.decimo.brutoCentavos * TETO_PRESENTES_FRACAO);
}

export function contasDoMes(state: GameState): number {
  const base = Math.round(
    (state.config.salarioMensalCentavos * FRACAO_CONTAS_DO_MES) / TOTAL_TURNOS,
  );
  return Math.round(base * (FATORES_CONTAS_DO_MES[state.turno - 1] ?? 1));
}

/** Total das contas do mês (os 10 turnos somados) — travado em teste por salário. */
export function contasDoMesTotal(state: GameState): number {
  let total = 0;
  for (let t = 1; t <= TOTAL_TURNOS; t++) total += contasDoMes({ ...state, turno: t });
  return total;
}

/**
 * Consome `valor` do dinheiro disponível em cascata: saldo → reserva →
 * janeiro → presentes. Devolve o estado atualizado e quanto foi de fato
 * consumido (o resto, se houver, é perda não coberta — registrada, nunca
 * ignorada em silêncio).
 */
export function consumirEmCascata(
  state: GameState,
  valorCentavos: number,
): { state: GameState; consumidoCentavos: number; faltouCentavos: number } {
  let restante = Math.max(0, valorCentavos);
  let saldo = state.saldoCentavos;
  const buckets = { ...state.buckets };
  const tirar = (disponivel: number): number => {
    const usado = Math.min(disponivel, restante);
    restante -= usado;
    return disponivel - usado;
  };
  saldo = tirar(saldo);
  buckets.reserva = tirar(buckets.reserva);
  buckets.janeiro = tirar(buckets.janeiro);
  buckets.presentes = tirar(buckets.presentes);
  return {
    state: { ...state, saldoCentavos: saldo, buckets },
    consumidoCentavos: valorCentavos - restante,
    faltouCentavos: restante,
  };
}

export function aplicarEscolha(state: GameState, opcaoId: string): GameState {
  if (state.fase !== 'jogando') throw new Error('O jogo já terminou.');
  if (state.eventoResolvido) throw new Error('O evento deste turno já foi resolvido.');
  const evento = eventoDoTurno(state);
  const opcao: OpcaoEvento | undefined = evento.opcoes.find((o) => o.id === opcaoId);
  if (!opcao) throw new Error(`Opção desconhecida: ${opcaoId}.`);
  let next: GameState = { ...state };
  if (opcao.dinheiroCentavos < 0) {
    const { state: aposPerda } = consumirEmCascata(next, -opcao.dinheiroCentavos);
    next = aposPerda;
    // Gasto que vira balde (ex.: comprar os presentes): o dinheiro não
    // some — ele é transferido para o balde correspondente. Pode passar do
    // teto sugerido: o final marca "acima do teto" e explica.
    if (opcao.paraBalde) {
      next = {
        ...next,
        buckets: { ...next.buckets, [opcao.paraBalde]: next.buckets[opcao.paraBalde] - opcao.dinheiroCentavos },
      };
    }
  } else if (opcao.dinheiroCentavos > 0) {
    next = { ...next, saldoCentavos: next.saldoCentavos + opcao.dinheiroCentavos };
  }
  if (evento.id === 'amigo-emprestimo' && opcao.id === 'emprestar') {
    next = { ...next, emprestimoAReceberCentavos: 20_000 };
  }
  const pontos = Math.max(0, next.pontos + opcao.pontos);
  next = {
    ...next,
    pontos,
    golpesEvitados: next.golpesEvitados + (evento.tipo === 'golpe' && opcao.correta ? 1 : 0),
    golpesCaidos: next.golpesCaidos + (evento.tipo === 'golpe' && !opcao.correta ? 1 : 0),
    eventoResolvido: true,
    escolhaAtual: {
      eventoId: evento.id,
      opcaoId: opcao.id,
      correta: opcao.correta,
      feedback: opcao.feedback,
      sinais: opcao.sinais ?? [],
      dinheiroCentavos: opcao.dinheiroCentavos,
      pontos: opcao.pontos,
    },
  };
  return next;
}

export function validarAlocacao(
  state: GameState,
  alocacao: Buckets,
): string | null {
  for (const [chave, valor] of Object.entries(alocacao) as Array<[keyof Buckets, number]>) {
    if (!Number.isInteger(valor) || valor < 0) {
      return `A alocação de ${chave} precisa ser um valor inteiro maior ou igual a zero.`;
    }
    if (valor % PASSO_ALOCACAO_CENTAVOS !== 0) {
      return 'A alocação precisa ser um valor inteiro em centavos.';
    }
  }
  const total = Object.values(alocacao).reduce((a, b) => a + b, 0);
  if (total > state.saldoCentavos) {
    return 'A alocação é maior que o saldo disponível.';
  }
  return null;
}

export function calcularFinal(state: GameState): FinalResultado {
  const janeiroCobertura = Math.min(1, state.buckets.janeiro / JANEIRO_TOTAL_CENTAVOS);
  const dividasQuitadas = state.dividasCentavos === 0;
  const reservaOk = state.buckets.reserva >= META_RESERVA_CENTAVOS;
  const presentesDentroDoTeto = state.buckets.presentes <= tetoPresentesCentavos(state);
  let pontos = state.pontos;
  if (janeiroCobertura >= 1) pontos += 100;
  if (dividasQuitadas) pontos += 50;
  if (reservaOk) pontos += 50;
  pontos = Math.min(1000, Math.max(0, pontos));
  let finalId: string;
  if (janeiroCobertura < 0.5) finalId = 'janeiro-no-vermelho';
  else if (state.golpesCaidos >= 2) finalId = 'caiu-no-golpe';
  else if (janeiroCobertura < 1) finalId = 'no-sufoco';
  else if (state.golpesCaidos === 0 && dividasQuitadas) finalId = 'dezembro-blindado';
  else finalId = 'janeiro-garantido';
  const meta = FINAIS.find((f) => f.id === finalId) ?? FINAIS[1];
  return {
    finalId,
    titulo: meta.titulo,
    descricao: meta.descricao,
    pontos,
    pontosMaximo: 1000,
    janeiroCobertura,
    dividasQuitadas,
    reservaOk,
    presentesDentroDoTeto,
    golpesEvitados: state.golpesEvitados,
    golpesCaidos: state.golpesCaidos,
    saldoFinalCentavos: state.saldoCentavos,
  };
}

export function avancarTurno(state: GameState, alocacao: Buckets): GameState {
  if (state.fase !== 'jogando') throw new Error('O jogo já terminou.');
  if (!state.eventoResolvido) throw new Error('Resolva o evento do turno antes de avançar.');
  const erro = validarAlocacao(state, alocacao);
  if (erro) throw new Error(erro);

  let next: GameState = { ...state };
  const custoMes = contasDoMes(state);

  // 1) A alocação entra nos baldes; o balde de dívidas paga a dívida na hora.
  const dividasPagas = Math.min(alocacao.dividas, next.dividasCentavos);
  next = {
    ...next,
    saldoCentavos: next.saldoCentavos - Object.values(alocacao).reduce((a, b) => a + b, 0),
    dividasCentavos: next.dividasCentavos - dividasPagas,
    buckets: {
      dividas: next.buckets.dividas + dividasPagas,
      janeiro: next.buckets.janeiro + alocacao.janeiro,
      presentes: next.buckets.presentes + alocacao.presentes,
      reserva: next.buckets.reserva + alocacao.reserva,
    },
  };

  // 2) Juros de 5% sobre o que restou da dívida.
  if (next.dividasCentavos > 0) {
    next = {
      ...next,
      dividasCentavos: Math.round(next.dividasCentavos * (1 + JUROS_DIVIDA_POR_TURNO)),
    };
  }

  // 3) Contas do mês, em cascata (saldo → reserva → janeiro → presentes).
  // Se o saldo não cobre o mês, a diferença sai dos baldes — e o jogo avisa.
  const saldoAntesContas = next.saldoCentavos;
  const cascata = consumirEmCascata(next, custoMes);
  next = cascata.state;
  const contasUsaramReserva = saldoAntesContas < custoMes;

  // 4) O amigo devolve o empréstimo no turno seguinte.
  if (next.emprestimoAReceberCentavos > 0) {
    next = {
      ...next,
      saldoCentavos: next.saldoCentavos + next.emprestimoAReceberCentavos,
      emprestimoAReceberCentavos: 0,
    };
  }

  const registro: TurnoRegistro = {
    turno: state.turno,
    eventoId: state.deck[state.turno - 1],
    escolhaId: state.escolhaAtual?.opcaoId ?? '',
    correta: state.escolhaAtual?.correta ?? false,
    dinheiroEventoCentavos: state.escolhaAtual?.dinheiroCentavos ?? 0,
    pontosEvento: state.escolhaAtual?.pontos ?? 0,
    alocacao: { ...alocacao },
    contasDoMesCentavos: custoMes,
    contasUsaramReserva,
    dividasAposCentavos: next.dividasCentavos,
    saldoAposCentavos: next.saldoCentavos,
  };

  const novoTurno = state.turno + 1;
  next = {
    ...next,
    historico: [...next.historico, registro],
    eventoResolvido: false,
    escolhaAtual: null,
  };

  if (novoTurno > TOTAL_TURNOS) {
    const final = calcularFinal(next);
    return { ...next, turno: TOTAL_TURNOS, fase: 'fim', final };
  }

  next = { ...next, turno: novoTurno };
  if (novoTurno === TOTAL_TURNOS && !next.segundaParcelaRecebida) {
    next = {
      ...next,
      saldoCentavos: next.saldoCentavos + next.decimo.segundaParcelaCentavos,
      segundaParcelaRecebida: true,
    };
  }
  return next;
}
