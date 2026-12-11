import { AvailableYear } from "@/types/availability";
import { AnalyticsPeriod, CategoryBreakdownItem, YearMonth } from "@/types/cost-analytics";

const SHORT_MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const LONG_MONTHS = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

export const MAX_PERIOD_MONTHS = 60;

export const formatCurrency = (value: number): string =>
    value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const formatCompactCurrency = (value: number): string =>
    value.toLocaleString("pt-BR", { notation: "compact", style: "currency", currency: "BRL", maximumFractionDigits: 1 });

export const formatSignedCurrency = (value: number): string =>
    `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatCurrency(Math.abs(value))}`;

export const formatPercent = (value: number | null | undefined): string => {
    if (value === null || value === undefined || Number.isNaN(value)) return "—";
    return `${value.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 2 })}%`;
};

export const formatSignedPercent = (value: number | null | undefined): string => {
    if (value === null || value === undefined || Number.isNaN(value)) return "—";
    return `${value > 0 ? "+" : value < 0 ? "−" : ""}${formatPercent(Math.abs(value))}`;
};

export const formatMonthShort = ({ year, month }: YearMonth): string =>
    `${SHORT_MONTHS[month - 1]}/${String(year).slice(-2)}`;

export const formatMonthLong = ({ year, month }: YearMonth): string => `${LONG_MONTHS[month - 1]} de ${year}`;

export const monthName = (month: number): string => LONG_MONTHS[month - 1];

export const toMonthIndex = ({ year, month }: YearMonth): number => year * 12 + (month - 1);

export const fromMonthIndex = (index: number): YearMonth => ({ year: Math.floor(index / 12), month: (index % 12) + 1 });

export const shiftMonth = (value: YearMonth, delta: number): YearMonth => fromMonthIndex(toMonthIndex(value) + delta);

export const sameMonth = (a: YearMonth, b: YearMonth): boolean => a.year === b.year && a.month === b.month;

export const monthsInPeriod = ({ start, end }: AnalyticsPeriod): number => toMonthIndex(end) - toMonthIndex(start) + 1;

export const currentYearMonth = (): YearMonth => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1 };
};

export const presetPeriod = (end: YearMonth, months: number): AnalyticsPeriod => ({
    start: shiftMonth(end, -(months - 1)),
    end
});

export const periodKey = ({ start, end }: AnalyticsPeriod): string =>
    `${start.year}-${start.month}_${end.year}-${end.month}`;

export const validatePeriod = (period: AnalyticsPeriod): string | null => {
    const length = monthsInPeriod(period);
    if (length < 1) return "O início do período deve ser anterior ou igual ao fim.";
    if (length > MAX_PERIOD_MONTHS) return `O período pode ter no máximo ${MAX_PERIOD_MONTHS} meses.`;
    return null;
};

export const flattenAvailablePeriods = (years: AvailableYear[]): YearMonth[] =>
    years
        .flatMap(item => item.availableMonth.map(m => ({ year: item.availableYear, month: m.value })))
        .sort((a, b) => toMonthIndex(b) - toMonthIndex(a));

export const pickDefaultMonth = (months: YearMonth[]): YearMonth | null => {
    if (months.length === 0) return null;
    const current = currentYearMonth();
    const currentIndex = toMonthIndex(current);
    return months.find(month => toMonthIndex(month) <= currentIndex) ?? months[months.length - 1];
};

export type CommitmentLevel = "ok" | "warning" | "danger";

export const commitmentLevel = (percentage: number | null): CommitmentLevel | null => {
    if (percentage === null || percentage === undefined) return null;
    if (percentage > 90) return "danger";
    if (percentage >= 70) return "warning";
    return "ok";
};

export const CATEGORY_PALETTE = [
    "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#14b8a6",
    "#f97316", "#84cc16", "#06b6d4", "#e11d48", "#eab308", "#6366f1"
];
export const OTHERS_COLOR = "#94a3b8";
export const UNCATEGORIZED_COLOR = "#64748b";
export const OTHERS_LABEL = "Outros";

export type CategoryColorResolver = (costDescriptionId: number | null, others?: boolean) => string;

export const createCategoryColorResolver = (ids: (number | null)[]): CategoryColorResolver => {
    const colors = new Map<number, string>();
    for (const id of ids) {
        if (id === null || colors.has(id)) continue;
        colors.set(id, CATEGORY_PALETTE[colors.size % CATEGORY_PALETTE.length]);
    }
    return (id, others = false) => {
        if (others) return OTHERS_COLOR;
        if (id === null) return UNCATEGORIZED_COLOR;
        return colors.get(id) ?? CATEGORY_PALETTE[Math.abs(id) % CATEGORY_PALETTE.length];
    };
};

export interface DonutSlice {
    key: string;
    costDescriptionId: number | null;
    name: string;
    total: number;
    share: number;
    others: boolean;
}

export const buildDonutSlices = (categories: CategoryBreakdownItem[], maxSlices = 8): DonutSlice[] => {
    const toSlice = (item: CategoryBreakdownItem): DonutSlice => ({
        key: item.costDescriptionId === null ? "uncategorized" : `c${item.costDescriptionId}`,
        costDescriptionId: item.costDescriptionId,
        name: item.name,
        total: item.total,
        share: item.shareOfCosts ?? 0,
        others: false
    });
    const slices = categories.filter(item => item.total > 0).map(toSlice);
    if (slices.length <= maxSlices) return slices;
    const kept = slices.slice(0, maxSlices - 1);
    const rest = slices.slice(maxSlices - 1);
    return [
        ...kept,
        {
            key: "others",
            costDescriptionId: null,
            name: OTHERS_LABEL,
            total: rest.reduce((sum, item) => sum + item.total, 0),
            share: rest.reduce((sum, item) => sum + item.share, 0),
            others: true
        }
    ];
};

export const ratio = (part: number, total: number): number => (total > 0 ? Math.min(100, Math.max(0, (part / total) * 100)) : 0);
