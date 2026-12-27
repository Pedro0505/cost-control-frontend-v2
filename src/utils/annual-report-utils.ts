import { AnnualReport } from "@/types/annual-report";
import { YearMonth } from "@/types/cost-analytics";

const SOURCE_LABELS: Record<string, string> = { PJ: "PJ (faturamento)", CLT: "CLT" };

export const incomeSourceLabel = (contractType: string | null) =>
    contractType === null ? "Outras rendas" : SOURCE_LABELS[contractType] ?? contractType;

export const reportYears = (available: YearMonth[], currentYear: number): number[] =>
    Array.from(new Set([currentYear, ...available.map(period => period.year).filter(year => year <= currentYear)])).sort((a, b) => b - a);

export const savingsMessage = ({ income, savingsRate }: Pick<AnnualReport, "income" | "savingsRate">): string => {
    if (income === 0 || savingsRate === null) return "Cadastre rendas para calcular";
    if (savingsRate < 0) return "Você gastou mais do que ganhou";
    return "Do que ganhou, sobrou esta parte";
};
