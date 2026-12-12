import { YearMonth } from "@/types/cost-analytics";

export interface CostCategory {
    id: number;
    name: string;
    descriptionCount: number;
    costCount: number;
}

export interface CostCategoryInput {
    name: string;
}

export interface CostCategorySelection {
    id: number | null;
    name: string;
}

export interface CostCategoryPayload {
    applyCategory: true;
    costCategoryId?: number;
    categoryName?: string;
}

export interface PeriodMonth extends YearMonth {
    total: number;
    income: number;
    incomePercentage: number | null;
    costCount: number;
}

export interface PeriodDescription {
    id: number | null;
    name: string;
    total: number;
    percentageOfCategory: number | null;
    costCount: number;
}

export interface PeriodCategory {
    id: number | null;
    name: string;
    uncategorized: boolean;
    total: number;
    paid: number;
    pending: number;
    percentage: number | null;
    averagePerMonth: number;
    monthsWithCost: number;
    costCount: number;
    monthly: number[];
    descriptions: PeriodDescription[];
}

export interface CategoryPeriodAnalytics {
    startYear: number;
    startMonth: number;
    endYear: number;
    endMonth: number;
    monthCount: number;
    total: number;
    paid: number;
    pending: number;
    recurrent: number;
    income: number;
    incomePercentage: number | null;
    averagePerMonth: number;
    uncategorizedTotal: number;
    costCount: number;
    highestMonth: PeriodMonth | null;
    lowestMonth: PeriodMonth | null;
    months: PeriodMonth[];
    categories: PeriodCategory[];
}
