export interface YearMonth {
    year: number;
    month: number;
}

export interface AnalyticsPeriod {
    start: YearMonth;
    end: YearMonth;
}

export interface CategoryBreakdownItem {
    costDescriptionId: number | null;
    name: string;
    total: number;
    paidAmount: number;
    pendingAmount: number;
    recurrentAmount: number;
    nonRecurrentAmount: number;
    costCount: number;
    shareOfCosts: number | null;
    shareOfIncome: number | null;
}

export interface CategoryBreakdown extends YearMonth {
    totalCost: number;
    totalIncome: number;
    totalPaid: number;
    totalPending: number;
    recurrentTotal: number;
    nonRecurrentTotal: number;
    incomeCommitmentPercentage: number | null;
    categoryCount: number;
    categories: CategoryBreakdownItem[];
}

export interface MonthTotals extends YearMonth {
    totalCost: number;
    totalIncome: number;
    incomeCommitmentPercentage: number | null;
}

export interface CategoryEvolutionSeries {
    costDescriptionId: number | null;
    name: string;
    others: boolean;
    total: number;
    monthlyAverage: number;
    values: number[];
}

export interface CategoryEvolution {
    months: MonthTotals[];
    series: CategoryEvolutionSeries[];
}

export type ComparisonStatus = "NEW" | "REMOVED" | "INCREASED" | "DECREASED" | "UNCHANGED";

export interface CategoryComparisonItem {
    costDescriptionId: number | null;
    name: string;
    currentTotal: number;
    baseTotal: number;
    difference: number;
    variationPercentage: number | null;
    status: ComparisonStatus;
}

export interface CategoryComparison {
    current: MonthTotals;
    base: MonthTotals;
    difference: number;
    variationPercentage: number | null;
    categories: CategoryComparisonItem[];
}

export interface CategoryHistoryMonth extends YearMonth {
    total: number;
    paidAmount: number;
    pendingAmount: number;
    shareOfMonthCosts: number | null;
}

export interface CategoryHistory {
    costDescriptionId: number;
    name: string;
    total: number;
    monthlyAverage: number;
    averageOverPeriod: number;
    monthsWithCost: number;
    highestMonth: CategoryHistoryMonth | null;
    lowestMonth: CategoryHistoryMonth | null;
    months: CategoryHistoryMonth[];
}

export interface SelectedCategory {
    costDescriptionId: number;
    name: string;
}
