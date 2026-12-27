export const queryKeys = {
    costs: (year: number, month: number) => ["costs", "month", year, month] as const,
    costsByPayment: (year: number, month: number) => ["costs", "payment", year, month] as const,
    financialBalance: (year: number, month: number) => ["financial-balance", year, month] as const,
    incomes: (page: number, size: number) => ["incomes", page, size] as const,
    contracts: (page: number, size: number) => ["contracts", page, size] as const,
    annualReport: (year: number) => ["annual-report", year] as const,
    costCategories: ["catalog", "cost-categories"] as const,
    costDescriptions: ["catalog", "cost-descriptions"] as const,
    costSharePeople: ["catalog", "cost-share-people"] as const,
    savingsGoals: ["savings-goals"] as const,
    savingsGoalDeposits: (id: number) => ["savings-goals", id, "deposits"] as const
};
