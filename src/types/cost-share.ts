export interface CostShareRefundInput {
    amount: number;
    refundDate: string | null;
    anticipated: boolean;
}

export interface CostShareRefund extends CostShareRefundInput {
    id: number;
    shareId: number;
}

export interface CostShare {
    id: number;
    costId: number;
    personId: number;
    personName: string;
    amount: number;
    refundedAmount: number;
    pendingAmount: number;
    anticipatedAmount: number;
    reimbursed: boolean;
    refunds: CostShareRefund[];
}

export interface CostShareInput {
    personId?: number;
    personName?: string;
    amount: number;
    refunds?: CostShareRefundInput[];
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
    refundedAmount: number;
    pendingAmount: number;
    reimbursed: boolean;
    refunds: CostShareRefund[];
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
