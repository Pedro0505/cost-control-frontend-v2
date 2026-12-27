import { describe, expect, it } from "vitest";
import { breakEvenCltSalary, breakEvenPjRevenue, cltGrossIncome, cltMonthlySteps, Comparison, cltResult, pjDetails, pjMonthlySteps, pjResult } from "@/utils/clt-pj-comparison";
import { netSalary, plrTax, simplesAnexoIIIRate, thirteenthBreakdown, thirteenthNet } from "@/utils/clt-pj-simulator";

const base = (overrides: Partial<Comparison> = {}): Comparison => ({
    clt: { grossSalary: 10000, dependents: 0, includeFgts: false, sellVacation: false, gains: [] },
    pj: { monthlyRevenue: 15000, monthsBilled: 12, dependents: 0, dasRate: null, proLabore: null, inssMonthly: null, irrfMonthly: null, extras: [] },
    costs: [],
    ...overrides
});

const line = (lines: { label: string; amount: number }[], label: string) => lines.find(l => l.label.startsWith(label))?.amount;

describe("cenário CLT", () => {
    it("mostra bruto, INSS e IRRF separados de salário, 13º e férias", () => {
        const { lines } = cltResult(base());
        const monthly = netSalary(10000);
        const thirteenth = thirteenthBreakdown(10000);
        expect(line(lines, "Salário bruto")).toBe(120000);
        expect(line(lines, "INSS × 12")).toBe(-monthly.inss * 12);
        expect(line(lines, "IRRF × 12")).toBe(-monthly.irrf * 12);
        expect(line(lines, "13º bruto")).toBe(10000);
        expect(line(lines, "INSS do 13º")).toBe(-thirteenth.inss);
        expect(line(lines, "IRRF do 13º")).toBe(-thirteenth.irrf);
        expect(line(lines, "1/3 de férias bruto")).toBe(3333.33);
        expect(lines.filter(l => l.deduction).every(l => l.amount < 0)).toBe(true);
    });

    it("mostra o contracheque do mês", () => {
        const steps = cltMonthlySteps(base().clt);
        expect(steps.map(s => [s.label, s.amount])).toEqual([["Bruto", 10000], ["INSS", 988.09], ["IRRF", 1569.55], ["Líquido", 7442.36]]);
    });

    it("soma salário, 13º e 1/3 de férias", () => {
        const result = cltResult(base());
        const vacationBonus = netSalary(10000 * 4 / 3).net - netSalary(10000).net;
        expect(result.annual).toBeCloseTo(netSalary(10000).net * 12 + thirteenthNet(10000) + vacationBonus, 1);
    });

    it("inclui FGTS e venda de férias quando marcados", () => {
        const result = cltResult(base({ clt: { ...base().clt, includeFgts: true, sellVacation: true } }));
        expect(line(result.lines, "FGTS")).toBe(10666.67);
        expect(line(result.lines, "Venda de 10 dias")).toBe(4444.44);
        expect(result.lines.find(l => l.label.startsWith("Venda"))?.deduction).toBe(false);
    });

    it("anualiza ganhos mensais e tributa PLR pela tabela própria", () => {
        const result = cltResult(base({
            clt: {
                ...base().clt,
                gains: [
                    { id: "1", label: "VR", amount: 1000, frequency: "monthly", kind: "benefit" },
                    { id: "2", label: "PLR", amount: 30000, frequency: "annual", kind: "plr" }
                ]
            }
        }));
        expect(line(result.lines, "VR")).toBe(12000);
        expect(line(result.lines, "PLR bruta")).toBe(30000);
        expect(line(result.lines, "IR da PLR")).toBe(-plrTax(30000));
    });

    it("desconta o IR e o INSS de bônus pagos na folha", () => {
        const result = cltResult(base({
            clt: { ...base().clt, gains: [{ id: "1", label: "Bônus", amount: 5000, frequency: "annual", kind: "taxable" }] }
        }));
        expect(line(result.lines, "Bônus bruto")).toBe(5000);
        const taxes = (line(result.lines, "INSS sobre Bônus") ?? 0) + (line(result.lines, "IRRF sobre Bônus") ?? 0);
        expect(taxes).toBeCloseTo(-5000 * 0.275, 0);
    });

    it("subtrai os custos do lado CLT", () => {
        const result = cltResult(base({ costs: [{ id: "1", label: "Transporte", pj: 0, clt: 300, frequency: "monthly", mode: "fixed" }] }));
        expect(line(result.lines, "Transporte")).toBe(-3600);
    });
});

describe("cenário PJ", () => {
    it("mostra o mês típico do PJ", () => {
        const steps = pjMonthlySteps(base().pj);
        expect(steps.map(s => [s.label, s.amount])).toEqual([["Faturamento", 15000], ["DAS", 900], ["INSS", 462], ["IRRF", 0], ["Sobra", 13638]]);
    });

    it("calcula DAS, pró-labore, INSS e IR automaticamente", () => {
        const details = pjDetails(base().pj);
        expect(details.dasRate).toBeCloseTo(0.06, 6);
        expect(details.proLabore).toBe(4200);
        expect(details.inssMonthly).toBe(462);
        expect(details.irrfMonthly).toBe(0);
        expect(pjResult(base()).annual).toBe(15000 * 12 * 0.94 - 462 * 12);
    });

    it("usa os valores informados no lugar dos automáticos", () => {
        const comparison = base({ pj: { ...base().pj, dasRate: 0.08, inssMonthly: 177.21, irrfMonthly: 50 } });
        const result = pjResult(comparison);
        expect(line(result.lines, "DAS")).toBe(-14400);
        expect(line(result.lines, "INSS")).toBeCloseTo(-2126.52, 2);
        expect(line(result.lines, "IR")).toBe(-600);
    });

    it("tributa os extras pelo DAS e desconta os custos do PJ", () => {
        const result = pjResult(base({
            pj: { ...base().pj, extras: [{ id: "1", label: "Bônus do cliente", amount: 12000, frequency: "annual" }] },
            costs: [{ id: "1", label: "Plano de saúde", pj: 800, clt: 0, frequency: "monthly", mode: "fixed" }]
        }));
        expect(line(result.lines, "Bônus do cliente")).toBe(12000);
        expect(line(result.lines, "DAS")).toBe(-Math.round(192000 * simplesAnexoIIIRate(192000) * 100) / 100);
        expect(simplesAnexoIIIRate(192000)).toBeCloseTo(0.06325, 5);
        expect(line(result.lines, "Plano de saúde")).toBe(-9600);
    });

    it("cobra o pró-labore nos 12 meses mesmo faturando 11", () => {
        const result = pjResult(base({ pj: { ...base().pj, monthsBilled: 11 } }));
        expect(line(result.lines, "Faturamento")).toBe(165000);
        expect(line(result.lines, "INSS")).toBe(-462 * 12);
    });
});

describe("custos percentuais", () => {
    const percentCost = { id: "p", label: "Trybe", pj: 17, clt: 17, frequency: "monthly" as const, mode: "percent" as const };

    it("aplica a porcentagem sobre o faturamento bruto do PJ, extras incluídos", () => {
        const result = pjResult(base({
            pj: { ...base().pj, extras: [{ id: "1", label: "Bônus", amount: 10000, frequency: "annual" }] },
            costs: [percentCost]
        }));
        expect(line(result.lines, "Trybe (17% dos ganhos brutos)")).toBeCloseTo(-(180000 + 10000) * 0.17, 2);
    });

    it("aplica a porcentagem sobre salário, 13º, 1/3 de férias, PLR e bônus no CLT", () => {
        const clt = {
            ...base().clt,
            includeFgts: true,
            sellVacation: true,
            gains: [
                { id: "1", label: "VR", amount: 1000, frequency: "monthly" as const, kind: "benefit" as const },
                { id: "2", label: "PLR", amount: 20000, frequency: "annual" as const, kind: "plr" as const }
            ]
        };
        expect(cltGrossIncome(clt)).toBe(Math.round((10000 * 13 + 10000 / 3 + 20000) * 100) / 100);
        const result = cltResult(base({ clt, costs: [percentCost] }));
        expect(line(result.lines, "Trybe")).toBeCloseTo(-cltGrossIncome(clt) * 0.17, 2);
    });

    it("ignora a frequência em custos percentuais", () => {
        const annual = pjResult(base({ costs: [{ ...percentCost, frequency: "annual" }] }));
        const monthly = pjResult(base({ costs: [percentCost] }));
        expect(annual.annual).toBe(monthly.annual);
    });

    it("continua achando o salário de empate", () => {
        const comparison = base({ costs: [percentCost] });
        const salary = breakEvenCltSalary(comparison)!;
        const pj = pjResult(comparison).annual;
        expect(cltResult({ ...comparison, clt: { ...comparison.clt, grossSalary: salary } }).annual).toBeGreaterThanOrEqual(pj);
        expect(cltResult({ ...comparison, clt: { ...comparison.clt, grossSalary: salary - 5 } }).annual).toBeLessThan(pj);
    });
});

describe("pontos de empate", () => {
    const comparison = base({
        clt: { ...base().clt, includeFgts: true, gains: [{ id: "1", label: "VR", amount: 1000, frequency: "monthly", kind: "benefit" }] },
        costs: [{ id: "1", label: "Plano de saúde", pj: 800, clt: 0, frequency: "monthly", mode: "fixed" }]
    });

    it("acha o salário CLT que iguala o PJ", () => {
        const salary = breakEvenCltSalary(comparison)!;
        const pj = pjResult(comparison).annual;
        expect(cltResult({ ...comparison, clt: { ...comparison.clt, grossSalary: salary } }).annual).toBeGreaterThanOrEqual(pj);
        expect(cltResult({ ...comparison, clt: { ...comparison.clt, grossSalary: salary - 5 } }).annual).toBeLessThan(pj);
    });

    it("acha o faturamento PJ que iguala o CLT", () => {
        const revenue = breakEvenPjRevenue(comparison)!;
        const clt = cltResult(comparison).annual;
        expect(pjResult({ ...comparison, pj: { ...comparison.pj, monthlyRevenue: revenue } }).annual).toBeGreaterThanOrEqual(clt);
        expect(pjResult({ ...comparison, pj: { ...comparison.pj, monthlyRevenue: revenue - 5 } }).annual).toBeLessThan(clt);
    });
});
