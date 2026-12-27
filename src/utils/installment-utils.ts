import { formatBRL, fromCents } from "@/utils/currency-utils";
import { shortMonthYearLabel } from "@/utils/date-utils";

export const MAX_INSTALLMENTS = 120;

export const parseInstallments = (value: string): number | null => {
    if (!value.trim()) return 1;
    const count = Number(value);
    return Number.isInteger(count) && count >= 1 && count <= MAX_INSTALLMENTS ? count : null;
};

export const lastInstallmentMonth = (year: number, month: number, count: number) => {
    const index = year * 12 + (month - 1) + (count - 1);
    return { year: Math.floor(index / 12), month: (index % 12) + 1 };
};

export const installmentsSummary = (installmentCents: number, count: number, year: number, month: number): string => {
    const last = lastInstallmentMonth(year, month, count);
    return `${count}x de ${formatBRL(fromCents(installmentCents))} · total ${formatBRL(fromCents(installmentCents * count))} · até ${shortMonthYearLabel(last.year, last.month)}`;
};
