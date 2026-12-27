export const TAX_YEAR = 2026;
export const MINIMUM_WAGE = 1621.0;
export const INSS_CEILING = 8475.55;
export const DEPENDENT_DEDUCTION = 189.59;
export const SIMPLIFIED_DISCOUNT = 607.2;
export const FGTS_RATE = 0.08;
export const FACTOR_R = 0.28;
export const PRO_LABORE_INSS_RATE = 0.11;

const INSS_BRACKETS: ReadonlyArray<[number, number]> = [
    [1621.0, 0.075],
    [2902.84, 0.09],
    [4354.27, 0.12],
    [INSS_CEILING, 0.14]
];

const IRRF_BRACKETS: ReadonlyArray<[number, number, number]> = [
    [2428.8, 0, 0],
    [2826.65, 0.075, 182.16],
    [3751.05, 0.15, 394.16],
    [4664.68, 0.225, 675.49],
    [Infinity, 0.275, 908.73]
];

const SIMPLES_ANEXO_III: ReadonlyArray<[number, number, number]> = [
    [180_000, 0.06, 0],
    [360_000, 0.112, 9_360],
    [720_000, 0.135, 17_640],
    [1_800_000, 0.16, 35_640],
    [3_600_000, 0.21, 125_640],
    [4_800_000, 0.33, 648_000]
];

export const round2 = (value: number) => Math.round(Number((value * 100).toPrecision(12))) / 100;

export function inssEmployee(gross: number): number {
    let total = 0;
    let floor = 0;
    for (const [limit, rate] of INSS_BRACKETS) {
        if (gross <= floor) break;
        total += (Math.min(gross, limit) - floor) * rate;
        floor = limit;
    }
    return round2(total);
}

export function inssProLabore(proLabore: number): number {
    return round2(Math.min(proLabore, INSS_CEILING) * PRO_LABORE_INSS_RATE);
}

function progressiveIrrf(base: number): number {
    const [, rate, deduction] = IRRF_BRACKETS.find(([limit]) => base <= limit)!;
    return Math.max(base * rate - deduction, 0);
}

const PLR_BRACKETS: ReadonlyArray<[number, number, number]> = [
    [8214.4, 0, 0],
    [9922.28, 0.075, 616.08],
    [13167.0, 0.15, 1360.25],
    [16380.38, 0.225, 2347.78],
    [Infinity, 0.275, 3166.8]
];

export function plrTax(plr: number): number {
    const [, rate, deduction] = PLR_BRACKETS.find(([limit]) => plr <= limit)!;
    return round2(Math.max(plr * rate - deduction, 0));
}

export function irrfReduction(gross: number, tax: number): number {
    if (gross <= 5000) return Math.min(tax, 312.89);
    if (gross <= 7350) return Math.min(tax, Math.max(978.62 - 0.133145 * gross, 0));
    return 0;
}

export function irrf(gross: number, inss: number, dependents = 0): number {
    const legal = inss + dependents * DEPENDENT_DEDUCTION;
    const base = Math.max(gross - Math.max(legal, SIMPLIFIED_DISCOUNT), 0);
    const tax = progressiveIrrf(base);
    return round2(Math.max(tax - irrfReduction(gross, tax), 0));
}

export function thirteenthBreakdown(gross: number, dependents = 0): { inss: number; irrf: number; net: number } {
    const inss = inssEmployee(gross);
    const base = Math.max(gross - inss - dependents * DEPENDENT_DEDUCTION, 0);
    const tax = progressiveIrrf(base);
    const irrfDue = round2(Math.max(tax - irrfReduction(gross, tax), 0));
    return { inss, irrf: irrfDue, net: round2(gross - inss - irrfDue) };
}

export function thirteenthNet(gross: number, dependents = 0): number {
    return thirteenthBreakdown(gross, dependents).net;
}

export function netSalary(gross: number, dependents = 0): { inss: number; irrf: number; net: number } {
    const inss = inssEmployee(gross);
    const tax = irrf(gross, inss, dependents);
    return { inss, irrf: tax, net: round2(gross - inss - tax) };
}

export function simplesAnexoIIIRate(annualRevenue: number): number {
    if (annualRevenue <= 0) return SIMPLES_ANEXO_III[0][1];
    const bracket = SIMPLES_ANEXO_III.find(([limit]) => annualRevenue <= limit) ?? SIMPLES_ANEXO_III[SIMPLES_ANEXO_III.length - 1];
    const [, nominal, deduction] = bracket;
    return (annualRevenue * nominal - deduction) / annualRevenue;
}
