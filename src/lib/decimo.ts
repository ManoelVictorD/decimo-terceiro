/**
 * decimo.ts — cálculo do 13º salário (Lei 4.090/1962).
 *
 * Regra real, com simplificação documentada: o 13º bruto é 1/12 do salário
 * por mês trabalhado no ano (fração igual ou superior a 15 dias conta como
 * mês cheio — aqui o jogador informa os meses cheios). A 1ª parcela é 50%
 * do bruto, paga até 30 de novembro, sem descontos. A 2ª parcela é o
 * restante com desconto de INSS e IRRF, paga até 20 de dezembro.
 *
 * INSS: tabela progressiva mensal vigente em 2026 (faixas de 7,5% a 14%,
 * teto de contribuição sobre R$ 7.786,02). IRRF: tabela mensal clássica
 * com dedução por faixa + R$ 189,59 por dependente — SIMPLIFICADA para o
 * jogo (a tabela do IRRF muda com frequência; o jogo ensina a mecânica, e
 * o README aponta a Receita Federal como fonte da tabela vigente).
 *
 * Tudo em centavos (inteiros). Entrada inválida é rejeitada com erro
 * explícito (fail-closed, baseline A9/A10) — nunca se calcula com dado
 * fora da faixa.
 */

export interface DecimoEntrada {
  /** Salário mensal bruto, em centavos. Faixa do jogo: R$ 1,00 a R$ 100.000,00. */
  salarioMensalCentavos: number;
  /** Meses trabalhados no ano (1 a 12). */
  mesesTrabalhados: number;
  /** Dependentes para o IRRF (0 a 20). */
  dependentes: number;
}

export interface DecimoResultado {
  brutoCentavos: number;
  primeiraParcelaCentavos: number;
  inssCentavos: number;
  irrfCentavos: number;
  segundaParcelaCentavos: number;
  liquidoCentavos: number;
}

const SALARIO_MAX_CENTAVOS = 10_000_000; // R$ 100.000,00
const DEPENDENTES_MAX = 20;

/** Faixas do INSS 2026: [teto da faixa em centavos, alíquota]. */
const INSS_FAIXAS: Array<[number, number]> = [
  [151_800, 0.075],
  [279_382, 0.09],
  [419_083, 0.12],
  [778_602, 0.14],
];

const DEDUCAO_DEPENDENTE_CENTAVOS = 18_959; // R$ 189,59

/** Faixas do IRRF mensal (simplificado): [teto da base em centavos, alíquota, dedução]. */
const IRRF_FAIXAS: Array<[number, number, number]> = [
  [225_920, 0, 0],
  [282_665, 0.075, 16_944],
  [375_105, 0.15, 38_144],
  [466_468, 0.225, 66_277],
  [Number.POSITIVE_INFINITY, 0.275, 89_600],
];

export function validarEntradaDecimo(entrada: DecimoEntrada): string | null {
  const { salarioMensalCentavos, mesesTrabalhados, dependentes } = entrada;
  if (!Number.isInteger(salarioMensalCentavos) || salarioMensalCentavos <= 0) {
    return 'O salário mensal precisa ser um valor inteiro em centavos maior que zero.';
  }
  if (salarioMensalCentavos > SALARIO_MAX_CENTAVOS) {
    return 'O salário mensal está acima do teto do jogo (R$ 100.000,00).';
  }
  if (!Number.isInteger(mesesTrabalhados) || mesesTrabalhados < 1 || mesesTrabalhados > 12) {
    return 'Os meses trabalhados precisam ser um número inteiro de 1 a 12.';
  }
  if (!Number.isInteger(dependentes) || dependentes < 0 || dependentes > DEPENDENTES_MAX) {
    return 'O número de dependentes precisa ser um inteiro de 0 a 20.';
  }
  return null;
}

/** INSS progressivo sobre a base (13º bruto). Teto: contribuição máxima da última faixa. */
export function calcularINSS(baseCentavos: number): number {
  if (!Number.isInteger(baseCentavos) || baseCentavos <= 0) return 0;
  let total = 0;
  let anterior = 0;
  for (const [teto, aliquota] of INSS_FAIXAS) {
    if (baseCentavos <= anterior) break;
    const faixa = Math.min(baseCentavos, teto) - anterior;
    total += faixa * aliquota;
    anterior = teto;
  }
  return Math.round(total);
}

/** IRRF sobre (bruto − INSS − dedução por dependente). Zero quando a base é isenta.
 * Total (mesma guarda de `calcularINSS`): entrada não inteira, não finita ou
 * negativa devolve 0 em vez de propagar `Infinity`/`NaN` — a função nunca
 * promete lançar, então nunca pode devolver lixo (auditoria 11/12, pass 3). */
export function calcularIRRF(brutoCentavos: number, inssCentavos: number, dependentes: number): number {
  if (
    !Number.isInteger(brutoCentavos) ||
    !Number.isInteger(inssCentavos) ||
    !Number.isInteger(dependentes) ||
    brutoCentavos < 0 ||
    inssCentavos < 0 ||
    dependentes < 0
  ) {
    return 0;
  }
  const base = brutoCentavos - inssCentavos - dependentes * DEDUCAO_DEPENDENTE_CENTAVOS;
  if (base <= 0) return 0;
  for (const [teto, aliquota, deducao] of IRRF_FAIXAS) {
    if (base <= teto) {
      return Math.max(0, Math.round(base * aliquota - deducao));
    }
  }
  return 0;
}

export function calcularDecimoTerceiro(entrada: DecimoEntrada): DecimoResultado {
  const erro = validarEntradaDecimo(entrada);
  if (erro) throw new Error(erro);
  const { salarioMensalCentavos, mesesTrabalhados, dependentes } = entrada;
  const brutoCentavos = Math.round((salarioMensalCentavos * mesesTrabalhados) / 12);
  const primeiraParcelaCentavos = Math.round(brutoCentavos / 2);
  const inssCentavos = calcularINSS(brutoCentavos);
  const irrfCentavos = calcularIRRF(brutoCentavos, inssCentavos, dependentes);
  const segundaParcelaCentavos = Math.max(
    0,
    brutoCentavos - primeiraParcelaCentavos - inssCentavos - irrfCentavos,
  );
  return {
    brutoCentavos,
    primeiraParcelaCentavos,
    inssCentavos,
    irrfCentavos,
    segundaParcelaCentavos,
    liquidoCentavos: primeiraParcelaCentavos + segundaParcelaCentavos,
  };
}

/** Teto do INSS 2026 (contribuição máxima mensal), em centavos — travado em teste. */
export const INSS_TETO_CENTAVOS = 89_964;
