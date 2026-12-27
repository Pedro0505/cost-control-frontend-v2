import {
    FACTOR_R,
    FGTS_RATE,
    inssProLabore,
    irrf,
    MINIMUM_WAGE,
    netSalary,
    plrTax,
    round2,
    simplesAnexoIIIRate,
    thirteenthBreakdown
} from "@/utils/clt-pj-simulator";

export type Frequency = "monthly" | "annual";
export type CltGainKind = "benefit" | "plr" | "taxable";

export interface CltGain {
    id: string;
    label: string;
    amount: number;
    frequency: Frequency;
    kind: CltGainKind;
}

export interface PjExtra {
    id: string;
    label: string;
    amount: number;
    frequency: Frequency;
}

export type CostMode = "fixed" | "percent";

export interface ScenarioCost {
    id: string;
    label: string;
    pj: number;
    clt: number;
    frequency: Frequency;
    mode: CostMode;
}

export type Override = number | null;

export interface CltScenario {
    grossSalary: number;
    dependents: number;
    includeFgts: boolean;
    sellVacation: boolean;
    gains: CltGain[];
}

export interface PjScenario {
    monthlyRevenue: number;
    monthsBilled: number;
    dependents: number;
    dasRate: Override;
    proLabore: Override;
    inssMonthly: Override;
    irrfMonthly: Override;
    extras: PjExtra[];
}

export interface Comparison {
    clt: CltScenario;
    pj: PjScenario;
    costs: ScenarioCost[];
}

export type LineGroup = "Salário" | "13º salário" | "Férias" | "FGTS" | "Ganhos" | "Faturamento" | "Impostos" | "Custos";

export interface Line {
    label: string;
    amount: number;
    group: LineGroup;
    deduction?: boolean;
}

export interface ScenarioResult {
    annual: number;
    monthlyAverage: number;
    lines: Line[];
}

export interface PjDetails {
    dasRate: number;
    proLabore: number;
    inssMonthly: number;
    irrfMonthly: number;
}

export const annualize = (amount: number, frequency: Frequency) => (frequency === "monthly" ? amount * 12 : amount);

export function cltResult({ clt, costs }: Pick<Comparison, "clt" | "costs">): ScenarioResult {
    const lines: Line[] = [];
    const add = (group: LineGroup, label: string, amount: number, deduction = false) => {
        if (amount !== 0) lines.push({ group, label, amount: deduction ? -amount : amount, deduction });
    };
    const gross = Math.max(clt.grossSalary, 0);

    if (gross > 0) {
        const monthly = netSalary(gross, clt.dependents);
        add("Salário", "Salário bruto × 12", gross * 12);
        add("Salário", "INSS × 12", monthly.inss * 12, true);
        add("Salário", "IRRF × 12", monthly.irrf * 12, true);

        const thirteenth = thirteenthBreakdown(gross, clt.dependents);
        add("13º salário", "13º bruto", gross);
        add("13º salário", "INSS do 13º", thirteenth.inss, true);
        add("13º salário", "IRRF do 13º", thirteenth.irrf, true);

        const vacationMonth = netSalary(gross * (4 / 3), clt.dependents);
        add("Férias", "1/3 de férias bruto", round2(gross / 3));
        add("Férias", "INSS sobre o 1/3", round2(vacationMonth.inss - monthly.inss), true);
        add("Férias", "IRRF sobre o 1/3", round2(vacationMonth.irrf - monthly.irrf), true);
        if (clt.sellVacation) add("Férias", "Venda de 10 dias + 1/3 (isento)", round2((gross / 3) * (4 / 3)));

        if (clt.includeFgts) add("FGTS", "FGTS 8% (salário, 13º e férias)", round2(gross * (13 + 1 / 3) * FGTS_RATE));
    }

    for (const gain of clt.gains) {
        const annual = annualize(gain.amount, gain.frequency);
        if (annual === 0) continue;
        const label = gain.label || "Ganho sem nome";
        if (gain.kind === "plr") {
            add("Ganhos", `${label} bruta`, annual);
            add("Ganhos", `IR da ${label}`, plrTax(annual), true);
        } else if (gain.kind === "taxable") {
            const taxes = taxableGainTaxes(clt, gain);
            add("Ganhos", `${label} bruto`, annual);
            add("Ganhos", `INSS sobre ${label}`, taxes.inss, true);
            add("Ganhos", `IRRF sobre ${label}`, taxes.irrf, true);
        } else {
            add("Ganhos", label, annual);
        }
    }

    const grossIncome = cltGrossIncome(clt);
    for (const cost of costs) {
        const { label, amount } = costLine(cost, cost.clt, grossIncome);
        add("Custos", label, amount, true);
    }

    return summarize(lines);
}

export function cltGrossIncome(clt: CltScenario): number {
    const gross = Math.max(clt.grossSalary, 0);
    const gains = clt.gains
        .filter(gain => gain.kind !== "benefit")
        .reduce((total, gain) => total + annualize(gain.amount, gain.frequency), 0);
    return round2(gross * 12 + gross + gross / 3 + gains);
}

export function pjGrossIncome(pj: PjScenario): number {
    const extras = pj.extras.reduce((total, extra) => total + annualize(extra.amount, extra.frequency), 0);
    return round2(pj.monthlyRevenue * pj.monthsBilled + extras);
}

function costLine(cost: ScenarioCost, value: number, grossIncome: number): { label: string; amount: number } {
    const name = cost.label || "Custo sem nome";
    if (cost.mode !== "percent") return { label: name, amount: annualize(value, cost.frequency) };
    const percent = value.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
    return { label: `${name} (${percent}% dos ganhos brutos)`, amount: round2((grossIncome * value) / 100) };
}

function taxableGainTaxes(clt: CltScenario, gain: CltGain): { inss: number; irrf: number } {
    const without = netSalary(clt.grossSalary, clt.dependents);
    const withGain = netSalary(clt.grossSalary + gain.amount, clt.dependents);
    const times = gain.frequency === "monthly" ? 12 : 1;
    return {
        inss: round2((withGain.inss - without.inss) * times),
        irrf: round2((withGain.irrf - without.irrf) * times)
    };
}

export function pjDetails(pj: PjScenario): PjDetails {
    const extras = pj.extras.reduce((total, extra) => total + annualize(extra.amount, extra.frequency), 0);
    const annualRevenue = pj.monthlyRevenue * pj.monthsBilled + extras;
    const dasRate = pj.dasRate ?? simplesAnexoIIIRate(annualRevenue);
    const proLabore = pj.proLabore ?? (pj.monthlyRevenue > 0 ? round2(Math.max(pj.monthlyRevenue * FACTOR_R, MINIMUM_WAGE)) : 0);
    const inssMonthly = pj.inssMonthly ?? inssProLabore(proLabore);
    const irrfMonthly = pj.irrfMonthly ?? irrf(proLabore, inssMonthly, pj.dependents);
    return { dasRate, proLabore, inssMonthly, irrfMonthly };
}

export function pjResult({ pj, costs }: Pick<Comparison, "pj" | "costs">): ScenarioResult {
    const details = pjDetails(pj);
    const lines: Line[] = [];
    const add = (group: LineGroup, label: string, amount: number, deduction = false) => {
        if (amount !== 0) lines.push({ group, label, amount: deduction ? -amount : amount, deduction });
    };

    add("Faturamento", `Faturamento × ${pj.monthsBilled}`, pj.monthlyRevenue * pj.monthsBilled);
    for (const extra of pj.extras) {
        add("Faturamento", extra.label || "Extra sem nome", annualize(extra.amount, extra.frequency));
    }

    const billed = lines.reduce((total, line) => total + line.amount, 0);
    const rate = (details.dasRate * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
    add("Impostos", `DAS (${rate}% do faturamento)`, round2(billed * details.dasRate), true);
    add("Impostos", "INSS do pró-labore × 12", details.inssMonthly * 12, true);
    add("Impostos", "IRRF do pró-labore × 12", details.irrfMonthly * 12, true);

    for (const cost of costs) {
        const { label, amount } = costLine(cost, cost.pj, billed);
        add("Custos", label, amount, true);
    }

    return summarize(lines);
}

function summarize(lines: Line[]): ScenarioResult {
    const rounded = lines.map(line => ({ ...line, amount: round2(line.amount) }));
    const annual = round2(rounded.reduce((total, line) => total + line.amount, 0));
    return { annual, monthlyAverage: round2(annual / 12), lines: rounded };
}

function bisect(target: number, evaluate: (value: number) => number, high: number): number | null {
    if (evaluate(high) < target) return null;
    let low = 0;
    for (let i = 0; i < 60; i++) {
        const mid = (low + high) / 2;
        if (evaluate(mid) >= target) high = mid;
        else low = mid;
    }
    return Math.ceil(high);
}

export function breakEvenCltSalary(comparison: Comparison): number | null {
    const target = pjResult(comparison).annual;
    return bisect(target, gross => cltResult({ ...comparison, clt: { ...comparison.clt, grossSalary: gross } }).annual, 500_000);
}

export function breakEvenPjRevenue(comparison: Comparison): number | null {
    const target = cltResult(comparison).annual;
    return bisect(target, revenue => pjResult({ ...comparison, pj: { ...comparison.pj, monthlyRevenue: revenue } }).annual, 500_000);
}

export interface MonthlyStep {
    label: string;
    amount: number;
    deduction?: boolean;
}

export function cltMonthlySteps(clt: CltScenario): MonthlyStep[] {
    const gross = Math.max(clt.grossSalary, 0);
    const monthly = netSalary(gross, clt.dependents);
    return [
        { label: "Bruto", amount: gross },
        { label: "INSS", amount: monthly.inss, deduction: true },
        { label: "IRRF", amount: monthly.irrf, deduction: true },
        { label: "Líquido", amount: monthly.net }
    ];
}

export function pjMonthlySteps(pj: PjScenario): MonthlyStep[] {
    const details = pjDetails(pj);
    const das = round2(pj.monthlyRevenue * details.dasRate);
    return [
        { label: "Faturamento", amount: pj.monthlyRevenue },
        { label: "DAS", amount: das, deduction: true },
        { label: "INSS", amount: details.inssMonthly, deduction: true },
        { label: "IRRF", amount: details.irrfMonthly, deduction: true },
        { label: "Sobra", amount: round2(pj.monthlyRevenue - das - details.inssMonthly - details.irrfMonthly) }
    ];
}
