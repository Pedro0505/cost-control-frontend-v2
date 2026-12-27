export interface SavingsGoal {
    id: number;
    name: string;
    targetAmount: number;
    savedAmount: number;
    remainingAmount: number;
    progressPercentage: number;
    deadline: string | null;
    monthsLeft: number | null;
    monthlyNeeded: number | null;
    achieved: boolean;
    overdue: boolean;
}

export interface SavingsGoalInput {
    name: string;
    targetAmount: number;
    deadline: string | null;
}

export interface SavingsGoalDeposit {
    id: number;
    amount: number;
    date: string;
    note: string | null;
}

export interface SavingsGoalDepositInput {
    amount: number;
    date: string;
    note: string | null;
}
