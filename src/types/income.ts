export type ContractType = "CLT" | "PJ";

export interface CreateIncomeInput {
    description: string;
    referenceDate: string;
    contractType: ContractType;
    amount?: number | null;
    businessDays?: number | null;
}

export interface UpdateIncomeInput {
    description: string;
    referenceDate: string;
    amount?: number | null;
    businessDays?: number | null;
}

export interface Income {
    id: number;
    amount: number;
    description: string;
    referenceDate: string;
    contractType: ContractType;
    businessDays: number | null;
}

export interface IncomePageResponse {
    content: Income[];
    totalPages: number;
    totalElements: number;
    number: number;
    last: boolean;
    first: boolean;
}
