import { describe, expect, it } from "vitest";
import {
    inssEmployee,
    inssProLabore,
    irrf,
    netSalary,
    plrTax,
    simplesAnexoIIIRate,
    thirteenthNet
} from "@/utils/clt-pj-simulator";

describe("INSS 2026", () => {
    it("aplica as faixas progressivas", () => {
        expect(inssEmployee(1621)).toBe(121.58);
        expect(inssEmployee(5000)).toBe(501.51);
    });

    it("para no teto de R$ 8.475,55", () => {
        expect(inssEmployee(8475.55)).toBe(988.09);
        expect(inssEmployee(20000)).toBe(988.09);
    });

    it("pró-labore paga 11% até o teto", () => {
        expect(inssProLabore(3000)).toBe(330);
        expect(inssProLabore(20000)).toBe(932.31);
    });
});

describe("IRRF 2026 com a redução da Lei 15.270", () => {
    it("zera o imposto até R$ 5.000", () => {
        expect(irrf(5000, inssEmployee(5000))).toBe(0);
        expect(irrf(4000, inssEmployee(4000))).toBe(0);
    });

    it("reduz parcialmente entre R$ 5.000 e R$ 7.350", () => {
        expect(irrf(5900, inssEmployee(5900))).toBe(348.14);
    });

    it("não reduz acima de R$ 7.350", () => {
        expect(irrf(10000, inssEmployee(10000))).toBe(1569.55);
    });

    it("desconta dependentes da base", () => {
        expect(irrf(10000, inssEmployee(10000), 1)).toBe(1517.41);
    });

    it("calcula o salário líquido", () => {
        expect(netSalary(10000)).toEqual({ inss: 988.09, irrf: 1569.55, net: 7442.36 });
    });
});

describe("Simples Nacional Anexo III", () => {
    it("usa 6% na primeira faixa", () => {
        expect(simplesAnexoIIIRate(120_000)).toBeCloseTo(0.06, 6);
    });

    it("usa a alíquota efetiva nas faixas seguintes", () => {
        expect(simplesAnexoIIIRate(240_000)).toBeCloseTo(0.073, 6);
    });
});

describe("tributações exclusivas", () => {
    it("aplica a tabela da PLR", () => {
        expect(plrTax(8214.4)).toBe(0);
        expect(plrTax(9922.28)).toBe(128.09);
        expect(plrTax(13167)).toBe(614.8);
        expect(plrTax(30000)).toBe(5083.2);
    });

    it("calcula o 13º sem o desconto simplificado", () => {
        expect(thirteenthNet(10000)).toBe(7442.36);
        expect(thirteenthNet(3000)).toBeLessThan(netSalary(3000).net + 0.01);
    });
});
