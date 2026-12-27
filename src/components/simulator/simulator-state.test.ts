import { describe, expect, it } from "vitest";
import { defaultForm, SimulatorForm, toComparison } from "@/components/simulator/simulator-state";

describe("toComparison", () => {
    it("converte os textos do formulário em números", () => {
        const form = defaultForm();
        form.clt.grossSalary = "12.500,50";
        form.pj.monthsBilled = "15";
        form.dependents = "2";
        const comparison = toComparison(form);
        expect(comparison.clt.grossSalary).toBe(12500.5);
        expect(comparison.pj.monthsBilled).toBe(12);
        expect(comparison.clt.dependents).toBe(2);
        expect(comparison.pj.dependents).toBe(2);
    });

    it("só usa valores manuais quando marcados e preenchidos", () => {
        const form = defaultForm();
        form.pj.inssMonthly = { manual: true, value: "177,21" };
        form.pj.dasRate = { manual: true, value: "" };
        form.pj.proLabore = { manual: false, value: "5000" };
        const { pj } = toComparison(form);
        expect(pj.inssMonthly).toBe(177.21);
        expect(pj.dasRate).toBeNull();
        expect(pj.proLabore).toBeNull();
    });

    it("converte a alíquota do DAS de porcentagem para fração", () => {
        const form = defaultForm();
        form.pj.dasRate = { manual: true, value: "8,5" };
        expect(toComparison(form).pj.dasRate).toBeCloseTo(0.085, 6);
    });

    it("trata custos salvos antes do tipo como valor fixo", () => {
        const form = defaultForm();
        const legacy = { ...form, costs: [{ id: "1", label: "Contador", pj: "300", clt: "0", frequency: "monthly" }] } as unknown as SimulatorForm;
        expect(toComparison(legacy).costs[0].mode).toBe("fixed");
    });
});
