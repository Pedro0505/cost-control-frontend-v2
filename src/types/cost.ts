import { MoneySummary } from "@/types/money-summary";

export interface Cost {
    id: number;
    calculationType: "FIXED" | "PERCENTAGE";
    amount: number;
    percentage: number;
    description: string;
    costDescriptionId: number;
    recurrent: boolean;
    paid: boolean;
}

export interface CostDescriptionReference {
    costDescriptionId?: number;
    description?: string;
}

export interface UpdateCostInput extends CostDescriptionReference {
    calculationType: "FIXED" | "PERCENTAGE";
    amount: number;
    percentage: number;
    recurrent: boolean;
    paid: boolean;
}

export interface MutationCostResponse extends Cost {
    moneySummary: MoneySummary;
}

export interface CreateCostInput extends CostDescriptionReference {
    referenceMonth: number;
    referenceYear: number;
    recurrent: boolean;
    paid: boolean;
    calculationType: "FIXED" | "PERCENTAGE";
    percentage: number;
    amount: number;
}

export interface CreateCostResponse {
    id: number;
    calculationType: string;
    amount: number;
    description: string;
    costDescriptionId: number;
    recurrent: boolean;
    paid: boolean;
    moneySummary: MoneySummary;
}

export interface PreviewImportCosts {
    id: number;
    calculationType: "FIXED" | "PERCENTAGE";
    amount: number;
    percentage: number;
    description: string;
    costDescriptionId: number;
}
