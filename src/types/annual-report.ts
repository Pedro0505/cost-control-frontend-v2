export interface AnnualMonth {
    month: number;
    income: number;
    expense: number;
    balance: number;
}

export interface AnnualCategory {
    id: number | null;
    name: string;
    total: number;
    percentage: number | null;
}

export interface AnnualCost {
    id: number;
    description: string;
    categoryName: string | null;
    month: number;
    amount: number;
    installmentNumber: number | null;
    installmentCount: number | null;
}

export interface AnnualIncomeSource {
    contractType: string | null;
    total: number;
}

export interface AnnualReport {
    year: number;
    lastMonth: number;
    partial: boolean;
    income: number;
    expense: number;
    balance: number;
    savingsRate: number | null;
    averageMonthlyExpense: number;
    upcomingExpense: number;
    mostExpensiveMonth: AnnualMonth | null;
    months: AnnualMonth[];
    categories: AnnualCategory[];
    topCosts: AnnualCost[];
    incomeSources: AnnualIncomeSource[];
}
