import { describe, expect, it } from 'vitest';
import {
  calcularDecimoTerceiro,
  calcularINSS,
  calcularIRRF,
  INSS_TETO_CENTAVOS,
  validarEntradaDecimo,
} from '../src/lib/decimo';

describe('calcularINSS — tabela progressiva 2026', () => {
  it('salário mínimo (R$ 1.518,00): só a 1ª faixa, 7,5%', () => {
    expect(calcularINSS(151_800)).toBe(11_385);
  });

  it('base zero ou negativa não cobra INSS', () => {
    expect(calcularINSS(0)).toBe(0);
    expect(calcularINSS(-100)).toBe(0);
  });

  it('teto: base acima de R$ 7.786,02 paga a contribuição máxima', () => {
    expect(calcularINSS(778_602)).toBe(INSS_TETO_CENTAVOS);
    expect(calcularINSS(778_602)).toBe(89_964);
    expect(calcularINSS(1_200_000)).toBe(INSS_TETO_CENTAVOS);
  });

  it('base intermediária soma as faixas (R$ 3.200,00)', () => {
    // 11385 + 127582×0,09 + 40618×0,12 = 27741,54 → 27742
    expect(calcularINSS(320_000)).toBe(27_742);
  });
});

describe('calcularIRRF — tabela mensal simplificada', () => {
  it('base isenta não paga IRRF', () => {
    expect(calcularIRRF(151_800, 11_385, 0)).toBe(0);
  });

  it('dependente reduz a base (R$ 189,59 por dependente)', () => {
    const semDependente = calcularIRRF(320_000, 27_742, 0);
    const comDependente = calcularIRRF(320_000, 27_742, 1);
    expect(comDependente).toBeLessThan(semDependente);
    expect(semDependente).toBe(5_695);
    // base com 1 dependente: 320000 − 27742 − 18959 = 273299 → 273299×0,075 − 16944 = 3553
    expect(comDependente).toBe(3_553);
  });

  it('faixa máxima: 27,5% com dedução de R$ 896,00', () => {
    // base = 1.200.000 − 89.964 = 1.110.036 → 1.110.036×0,275 − 89.600 = 215.660
    expect(calcularIRRF(1_200_000, 89_964, 0)).toBe(215_660);
  });

  it('é total: entrada inválida devolve 0 em vez de Infinity/NaN (auditoria 11/12, pass 3)', () => {
    expect(calcularIRRF(Infinity, 0, 0)).toBe(0);
    expect(calcularIRRF(NaN, 0, 0)).toBe(0);
    expect(calcularIRRF(320_000, Infinity, 0)).toBe(0);
    expect(calcularIRRF(320_000, 27_742, NaN)).toBe(0);
    expect(calcularIRRF(320_000, 27_742, 1.5)).toBe(0);
    expect(calcularIRRF(-1, 0, 0)).toBe(0);
    expect(calcularIRRF(320_000, -1, 0)).toBe(0);
    expect(calcularIRRF(320_000, 27_742, -1)).toBe(0);
  });
});

describe('calcularDecimoTerceiro — regra da Lei 4.090/1962', () => {
  it('salário R$ 3.200, 12 meses, sem dependentes', () => {
    const r = calcularDecimoTerceiro({ salarioMensalCentavos: 320_000, mesesTrabalhados: 12, dependentes: 0 });
    expect(r.brutoCentavos).toBe(320_000);
    expect(r.primeiraParcelaCentavos).toBe(160_000);
    expect(r.inssCentavos).toBe(27_742);
    expect(r.irrfCentavos).toBe(5_695);
    expect(r.segundaParcelaCentavos).toBe(126_563);
    expect(r.liquidoCentavos).toBe(286_563);
    expect(r.primeiraParcelaCentavos + r.segundaParcelaCentavos).toBe(r.liquidoCentavos);
  });

  it('salário mínimo R$ 1.518, 12 meses: sem IRRF', () => {
    const r = calcularDecimoTerceiro({ salarioMensalCentavos: 151_800, mesesTrabalhados: 12, dependentes: 0 });
    expect(r.brutoCentavos).toBe(151_800);
    expect(r.primeiraParcelaCentavos).toBe(75_900);
    expect(r.inssCentavos).toBe(11_385);
    expect(r.irrfCentavos).toBe(0);
    expect(r.segundaParcelaCentavos).toBe(64_515);
    expect(r.liquidoCentavos).toBe(140_415);
  });

  it('6 meses trabalhados: bruto proporcional (metade)', () => {
    const r = calcularDecimoTerceiro({ salarioMensalCentavos: 320_000, mesesTrabalhados: 6, dependentes: 0 });
    expect(r.brutoCentavos).toBe(160_000);
    expect(r.primeiraParcelaCentavos).toBe(80_000);
    expect(r.inssCentavos).toBe(12_123);
    expect(r.irrfCentavos).toBe(0);
    expect(r.segundaParcelaCentavos).toBe(67_877);
  });

  it('1 mês trabalhado: 1/12 do salário', () => {
    const r = calcularDecimoTerceiro({ salarioMensalCentavos: 320_000, mesesTrabalhados: 1, dependentes: 0 });
    expect(r.brutoCentavos).toBe(26_667);
    expect(r.primeiraParcelaCentavos).toBe(13_334);
  });

  it('salário alto R$ 12.000: INSS no teto e IRRF na faixa máxima', () => {
    const r = calcularDecimoTerceiro({ salarioMensalCentavos: 1_200_000, mesesTrabalhados: 12, dependentes: 0 });
    expect(r.brutoCentavos).toBe(1_200_000);
    expect(r.inssCentavos).toBe(INSS_TETO_CENTAVOS);
    expect(r.irrfCentavos).toBe(215_660);
    expect(r.segundaParcelaCentavos).toBe(294_376);
  });

  it('a 2ª parcela nunca é negativa (salário baixo com dependentes)', () => {
    const r = calcularDecimoTerceiro({ salarioMensalCentavos: 151_800, mesesTrabalhados: 1, dependentes: 5 });
    expect(r.segundaParcelaCentavos).toBeGreaterThanOrEqual(0);
    expect(r.liquidoCentavos).toBe(r.primeiraParcelaCentavos + r.segundaParcelaCentavos);
  });
});

describe('validarEntradaDecimo — fail-closed', () => {
  it('rejeita salário zero, negativo ou acima do teto', () => {
    expect(validarEntradaDecimo({ salarioMensalCentavos: 0, mesesTrabalhados: 12, dependentes: 0 })).toMatch(/salário/);
    expect(validarEntradaDecimo({ salarioMensalCentavos: -1, mesesTrabalhados: 12, dependentes: 0 })).toMatch(/salário/);
    expect(validarEntradaDecimo({ salarioMensalCentavos: 10_000_001, mesesTrabalhados: 12, dependentes: 0 })).toMatch(/teto/);
  });

  it('rejeita meses fora de 1–12 e dependentes fora de 0–20', () => {
    expect(validarEntradaDecimo({ salarioMensalCentavos: 320_000, mesesTrabalhados: 0, dependentes: 0 })).toMatch(/meses/);
    expect(validarEntradaDecimo({ salarioMensalCentavos: 320_000, mesesTrabalhados: 13, dependentes: 0 })).toMatch(/meses/);
    expect(validarEntradaDecimo({ salarioMensalCentavos: 320_000, mesesTrabalhados: 12, dependentes: 21 })).toMatch(/dependentes/);
    expect(validarEntradaDecimo({ salarioMensalCentavos: 320_000, mesesTrabalhados: 12.5, dependentes: 0 })).toMatch(/meses/);
  });

  it('aceita entrada válida e calcularDecimoTerceiro lança em entrada inválida', () => {
    expect(validarEntradaDecimo({ salarioMensalCentavos: 320_000, mesesTrabalhados: 12, dependentes: 0 })).toBeNull();
    expect(() =>
      calcularDecimoTerceiro({ salarioMensalCentavos: 0, mesesTrabalhados: 12, dependentes: 0 }),
    ).toThrow(/salário/);
  });
});
