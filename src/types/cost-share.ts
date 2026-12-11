export interface CostShare {
    id: number;
    costId: number;
    personId: number;
    personName: string;
    amount: number;
    reimbursed: boolean;
}

export interface CostShareInput {
    personId?: number;
    personName?: string;
    amount: number;
    reimbursed?: boolean;
}

export interface CostSharePerson {
    id: number;
    name: string;
    usageCount: number;
}

export interface CostSharePersonInput {
    name: string;
}

export interface CostSharePersonSelection {
    id: number | null;
    name: string;
}

export interface ReceivableItem {
    shareId: number;
    costId: number;
    costDescription: string;
    costAmount: number;
    amount: number;
    reimbursed: boolean;
}

export interface ReceivablePerson {
    personId: number;
    personName: string;
    total: number;
    reimbursed: number;
    pending: number;
    items: ReceivableItem[];
}

export interface Receivables {
    year: number;
    month: number;
    totalPaid: number;
    ownAmount: number;
    totalShared: number;
    totalReimbursed: number;
    totalPending: number;
    people: ReceivablePerson[];
}
