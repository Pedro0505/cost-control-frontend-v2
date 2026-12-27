import { MoneySummary } from "@/types/money-summary";
import { CostShare, CostShareInput } from "@/types/cost-share";

export interface Cost {
    id: number;
    calculationType: "FIXED" | "PERCENTAGE";
    amount: number;
    percentage: number;
    description: string;
    costDescriptionId: number;
    costCategoryId: number | null;
    costCategoryName: string | null;
    recurrent: boolean;
    paid: boolean;
    paymentDate: string | null;
    referenceYear: number;
    referenceMonth: number;
    installmentNumber?: number | null;
    installmentCount?: number | null;
    sharedAmount: number;
    ownAmount: number;
    pendingReimbursement: number;
    shares: CostShare[];
}

export interface CostDescriptionReference {
    costDescriptionId?: number;
    description?: string;
}

export interface CostCategoryReference {
    applyCategory?: boolean;
    costCategoryId?: number;
    categoryName?: string;
}

export interface UpdateCostInput extends CostDescriptionReference, CostCategoryReference {
    calculationType: "FIXED" | "PERCENTAGE";
    amount: number;
    percentage: number;
    recurrent: boolean;
    paid: boolean;
    paymentDate: string | null;
    shares?: CostShareInput[] | null;
}

export interface MutationCostResponse extends Omit<Cost, "pendingReimbursement" | "referenceYear" | "referenceMonth"> {
    pendingReimbursement?: number;
    moneySummary: MoneySummary;
}

export interface CreateCostInput extends CostDescriptionReference, CostCategoryReference {
    referenceMonth: number;
    referenceYear: number;
    recurrent: boolean;
    paid: boolean;
    paymentDate: string | null;
    calculationType: "FIXED" | "PERCENTAGE";
    percentage: number;
    amount: number;
    shares?: CostShareInput[];
    installments?: number;
}

export interface CreateCostResponse {
    id: number;
    calculationType: string;
    amount: number;
    description: string;
    costDescriptionId: number;
    costCategoryId: number | null;
    costCategoryName: string | null;
    recurrent: boolean;
    paid: boolean;
    sharedAmount: number;
    ownAmount: number;
    shares: CostShare[];
    moneySummary: MoneySummary;
}

export interface PreviewImportCosts {
    id: number;
    calculationType: "FIXED" | "PERCENTAGE";
    amount: number;
    percentage: number;
    description: string;
    costDescriptionId: number;
    sharedAmount: number;
    sharesExceedAmount: boolean;
}

export const calculationTypeLabels: Record<Cost["calculationType"], string> = {
    FIXED: "Fixo",
    PERCENTAGE: "Percentual",
};
