import { MoneySummary } from "@/types/money-summary";

export type { MoneySummary };

export type Cost = {
    id: number;
    calculationType: "FIXED" | "PERCENTAGE";
    amount: number;
    description: string;
    recurrent: boolean;
    paid: boolean;
};

export type BalanceSummary = {
    moneySummary: MoneySummary;
    costs: Cost[];
};
