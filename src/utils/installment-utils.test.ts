import { describe, expect, it } from "vitest";
import { installmentsSummary, lastInstallmentMonth, parseInstallments } from "@/utils/installment-utils";

describe("parcelas", () => {
    it("aceita vazio como à vista e recusa quantidades inválidas", () => {
        expect(parseInstallments("")).toBe(1);
        expect(parseInstallments("10")).toBe(10);
        expect(parseInstallments("0")).toBeNull();
        expect(parseInstallments("121")).toBeNull();
    });

    it("acha o mês da última parcela na virada do ano", () => {
        expect(lastInstallmentMonth(2026, 11, 3)).toEqual({ year: 2027, month: 1 });
        expect(lastInstallmentMonth(2026, 1, 12)).toEqual({ year: 2026, month: 12 });
    });

    it("resume valor da parcela, total e mês final", () => {
        const text = installmentsSummary(35000, 10, 2026, 12).replace(/\s/g, " ");
        expect(text).toContain("10x de R$ 350,00 · total R$ 3.500,00 · até");
        expect(text).toContain("2027");
    });
});
