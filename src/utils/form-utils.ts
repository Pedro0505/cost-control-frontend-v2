const GROUPED_BR = /^[1-9]\d{0,2}(\.\d{3})+(,\d*)?$/;
const GROUPED_US = /^[1-9]\d{0,2}(,\d{3})+\.\d*$/;
const PLAIN_DECIMAL = /^(\d+([.,]\d*)?|[.,]\d+)$/;

export const parseDecimal = (value: string): number | null => {
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (GROUPED_BR.test(trimmed)) return Number(trimmed.replace(/\./g, "").replace(",", "."));
    if (GROUPED_US.test(trimmed)) return Number(trimmed.replace(/,/g, ""));
    if (PLAIN_DECIMAL.test(trimmed)) return Number(trimmed.replace(",", "."));
    return NaN;
};

export const getAmountError = (value: string): string | undefined =>
    Number.isNaN(parseDecimal(value)) ? "Valor inválido." : undefined;

export const sanitizeDecimalInput = (value: string): string => value.replace(/[^0-9.,]/g, "");

export const sanitizeIntegerInput = (value: string): string => value.replace(/[^0-9]/g, "");

export const todayIsoDate = (): string => {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${now.getFullYear()}-${month}-${day}`;
};

export const isIsoDate = (value: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(value);

export const toIsoDate = (date: Date): string => {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${date.getFullYear()}-${month}-${day}`;
};

export const monthBounds = (isoDate: string): { min: string; max: string } => {
    const [year, month] = isoDate.split("-").map(Number);
    return {
        min: toIsoDate(new Date(year, month - 1, 1)),
        max: toIsoDate(new Date(year, month, 0))
    };
};

export const lastDayOfPreviousMonth = (isoDate: string): string => {
    const [year, month] = isoDate.split("-").map(Number);
    return toIsoDate(new Date(year, month - 1, 0));
};

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const getPercentageError = (value: string): string | undefined => {
    const parsed = parseDecimal(value);
    if (parsed === null) return undefined;
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 100) return "A porcentagem deve estar entre 0 e 100.";
    return undefined;
};
