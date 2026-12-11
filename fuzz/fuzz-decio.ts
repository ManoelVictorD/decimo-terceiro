// A46 — fuzzing do cálculo do 13º + validação de save (fast-check) (baseline v2.9).
//
// Os alvos são as funções que consomem entrada não confiável: `validarEntradaDecimo`
// e `calcularDecimoTerceiro` (src/lib/decimo.ts — valores do formulário do jogador),
// `reaisParaCentavos`/`formatarBRL` (src/lib/format.ts) e `validarSave`
// (src/lib/storage.ts — JSON do localStorage, editável pelo jogador).
// Contrato documentado: a validação nunca lança (devolve erro ou null);
// o cálculo válido respeita as invariantes (bruto, parcelas, teto do INSS);
// save corrompido vira null, nunca crash. O harness fica em fuzz/fuzz-*.ts
// (sem sufixo .test — o `npm test` padrão não o pega) e roda só aqui, via
// fuzz/vitest.fuzz.config.ts. FUZZ_RUNS escala as execuções (padrão 1000;
// o job usa 5000).
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  calcularDecimoTerceiro,
  calcularINSS,
  calcularIRRF,
  INSS_TETO_CENTAVOS,
  validarEntradaDecimo,
  type DecimoEntrada,
} from '../src/lib/decimo';
import { formatarBRL, reaisParaCentavos } from '../src/lib/format';
import { validarSave } from '../src/lib/storage';

const RUNS = Number(process.env.FUZZ_RUNS ?? 1000);

const entradaValidaArb = fc.record({
  salarioMensalCentavos: fc.integer({ min: 1, max: 10_000_000 }),
  mesesTrabalhados: fc.integer({ min: 1, max: 12 }),
  dependentes: fc.integer({ min: 0, max: 20 }),
});

const numeroArb = fc.oneof(
  fc.integer(),
  fc.double(),
  fc.constant(Number.NaN),
  fc.constant(Number.POSITIVE_INFINITY),
  fc.constant(Number.NEGATIVE_INFINITY),
);

const entradaArb = fc.record({
  salarioMensalCentavos: numeroArb,
  mesesTrabalhados: numeroArb,
  dependentes: numeroArb,
});

function assertInvariantes(
  entrada: DecimoEntrada,
  resultado: ReturnType<typeof calcularDecimoTerceiro>,
): void {
  expect(Number.isInteger(resultado.brutoCentavos)).toBe(true);
  expect(resultado.brutoCentavos).toBe(
    Math.round((entrada.salarioMensalCentavos * entrada.mesesTrabalhados) / 12),
  );
  expect(resultado.primeiraParcelaCentavos).toBe(Math.round(resultado.brutoCentavos / 2));
  expect(Number.isInteger(resultado.inssCentavos)).toBe(true);
  expect(resultado.inssCentavos).toBeGreaterThanOrEqual(0);
  expect(resultado.inssCentavos).toBeLessThanOrEqual(INSS_TETO_CENTAVOS);
  expect(Number.isInteger(resultado.irrfCentavos)).toBe(true);
  expect(resultado.irrfCentavos).toBeGreaterThanOrEqual(0);
  expect(Number.isInteger(resultado.segundaParcelaCentavos)).toBe(true);
  expect(resultado.segundaParcelaCentavos).toBeGreaterThanOrEqual(0);
  expect(resultado.segundaParcelaCentavos).toBe(
    Math.max(
      0,
      resultado.brutoCentavos -
        resultado.primeiraParcelaCentavos -
        resultado.inssCentavos -
        resultado.irrfCentavos,
    ),
  );
  expect(resultado.liquidoCentavos).toBe(
    resultado.primeiraParcelaCentavos + resultado.segundaParcelaCentavos,
  );
}

describe('fuzz: validação e cálculo do 13º', () => {
  it('validação nunca lança em entrada arbitrária', () => {
    fc.assert(
      fc.property(entradaArb, (entrada) => {
        const erro = validarEntradaDecimo(entrada);
        expect(erro === null || typeof erro === 'string').toBe(true);
      }),
      { numRuns: RUNS },
    );
  });

  it('cálculo válido respeita as invariantes', () => {
    fc.assert(
      fc.property(entradaValidaArb, (entrada) => {
        assertInvariantes(entrada, calcularDecimoTerceiro(entrada));
      }),
      { numRuns: RUNS },
    );
  });

  it('INSS/IRRF nunca lançam e ficam na faixa', () => {
    fc.assert(
      fc.property(
        fc.integer(),
        fc.integer(),
        fc.integer({ min: 0, max: 20 }),
        (base, inss, dependentes) => {
          const inssCalculado = calcularINSS(base);
          expect(Number.isInteger(inssCalculado)).toBe(true);
          expect(inssCalculado).toBeGreaterThanOrEqual(0);
          expect(inssCalculado).toBeLessThanOrEqual(INSS_TETO_CENTAVOS);
          const irrfCalculado = calcularIRRF(base, inss, dependentes);
          expect(Number.isInteger(irrfCalculado)).toBe(true);
          expect(irrfCalculado).toBeGreaterThanOrEqual(0);
        },
      ),
      { numRuns: RUNS },
    );
  });

  it('formatação nunca lança em número arbitrário', () => {
    fc.assert(
      fc.property(fc.double(), (valor) => {
        const centavos = reaisParaCentavos(valor);
        expect(Number.isInteger(centavos)).toBe(true);
        const texto = formatarBRL(centavos);
        expect(typeof texto).toBe('string');
        expect(texto.length).toBeGreaterThan(0);
      }),
      { numRuns: RUNS },
    );
  });

  it('validarSave nunca lança em JSON arbitrário', () => {
    fc.assert(
      fc.property(fc.jsonValue({ maxDepth: 4 }), (dado) => {
        const resultado = validarSave(dado);
        expect(resultado === null || typeof resultado === 'object').toBe(true);
      }),
      { numRuns: RUNS },
    );
  });
});
