// Testes antecipatórios (A109): metamórfico + golden + combinatorial.
import { describe, expect, it } from "vitest";
import { calcularDecimoTerceiro } from "../src/lib/decimo";

describe("antecipatórios décimo", () => {
  it("metamórfico: dobrar o salário dobra o bruto (meses fixos)", () => {
    const a = calcularDecimoTerceiro({ salarioMensalCentavos: 200000, mesesTrabalhados: 12, dependentes: 0 });
    const b = calcularDecimoTerceiro({ salarioMensalCentavos: 400000, mesesTrabalhados: 12, dependentes: 0 });
    expect(b.brutoCentavos).toBe(a.brutoCentavos * 2);
  });
  it("golden: R$ 3.200, 12 meses, 0 dependentes", () => {
    const r = calcularDecimoTerceiro({ salarioMensalCentavos: 320000, mesesTrabalhados: 12, dependentes: 0 });
    expect(r.liquidoCentavos).toBe(286563);
    expect(r.primeiraParcelaCentavos).toBe(160000);
  });
  it("combinatorial: meses × dependentes sempre líquido entre 0 e bruto", () => {
    for (const meses of [1, 6, 12]) {
      for (const dependentes of [0, 2, 5]) {
        const r = calcularDecimoTerceiro({ salarioMensalCentavos: 320000, mesesTrabalhados: meses, dependentes });
        expect(r.liquidoCentavos).toBeGreaterThanOrEqual(0);
        expect(r.liquidoCentavos).toBeLessThanOrEqual(r.brutoCentavos);
      }
    }
  });
});
