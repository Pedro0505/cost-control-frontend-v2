import { describe, expect, it } from "vitest";
import { incomeSourceLabel, reportYears, savingsMessage } from "@/utils/annual-report-utils";

describe("relatório anual", () => {
    it("lista os anos com dados sem repetir e sem anos futuros de parcelas", () => {
        expect(reportYears([{ year: 2025, month: 1 }, { year: 2025, month: 2 }, { year: 2027, month: 1 }], 2026)).toEqual([2026, 2025]);
    });

    it("nomeia as origens da renda", () => {
        expect(incomeSourceLabel("PJ")).toBe("PJ (faturamento)");
        expect(incomeSourceLabel(null)).toBe("Outras rendas");
    });

    it("explica a taxa de poupança", () => {
        expect(savingsMessage({ income: 0, savingsRate: null })).toBe("Cadastre rendas para calcular");
        expect(savingsMessage({ income: 100, savingsRate: -5 })).toBe("Você gastou mais do que ganhou");
        expect(savingsMessage({ income: 100, savingsRate: 20 })).toBe("Do que ganhou, sobrou esta parte");
    });
});
