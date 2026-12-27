export const SYNC_FORMAT = "cost-control-sync";
export const SYNC_VERSION = 3;

export type SyncSource = "web" | "app";
export type SyncContractType = "PJ" | "CLT";
export type SyncCalculationType = "FIXED" | "PERCENTAGE";

export interface SyncContract {
    key: string;
    type: SyncContractType;
    initDate: string;
    endDate: string | null;
    hourlyRate: string | null;
    grossSalary: string | null;
    netSalary: string | null;
}

export interface SyncIncome {
    description: string;
    amount: string;
    referenceDate: string;
    contractKey: string | null;
    manualAmount: boolean | null;
}

export interface SyncShareRefund {
    amount: string;
    date: string | null;
    anticipated: boolean;
}

export interface SyncCostShare {
    person: string;
    amount: string;
    reimbursed: boolean;
    refunds?: SyncShareRefund[] | null;
}

export interface SyncCategory {
    name: string;
    descriptions: string[];
}

export interface SyncInstallment {
    group: string;
    number: number;
    count: number;
}

export interface SyncCost {
    description: string;
    category?: string | null;
    amount: string;
    percentage: string;
    calculationType: SyncCalculationType;
    paid: boolean;
    recurrent: boolean;
    shares: SyncCostShare[];
    paymentDate?: string | null;
    installment?: SyncInstallment | null;
}

export interface SyncPjWork {
    contractKey: string;
    businessDays: number;
}

export interface SyncMonth {
    year: number;
    month: number;
    incomes: SyncIncome[];
    costs: SyncCost[];
    pjWorks: SyncPjWork[];
}

export interface SyncDeletedContract {
    key: string;
    replacedBy: string | null;
}

export interface SyncContractRename {
    from: string;
    to: string;
}

export interface SyncPackage {
    format: typeof SYNC_FORMAT;
    version: number;
    source: SyncSource | string;
    exportedAt: string;
    contracts: SyncContract[];
    people: string[];
    categories: SyncCategory[] | null;
    months: SyncMonth[];
    deletedContracts: SyncDeletedContract[] | null;
}

export interface SyncMonthRef {
    year: number;
    month: number;
}

export interface SyncImportInput {
    data: SyncPackage;
    months: SyncMonthRef[];
    updateContracts: boolean;
    deleteContracts: string[];
    renameContracts: SyncContractRename[];
}

export interface SyncImportResult {
    monthsReplaced: number;
    contractsCreated: number;
    contractsUpdated: number;
    contractsDeleted: number;
    incomesImported: number;
    costsImported: number;
    peopleCreated: number;
    categoriesCreated: number;
}

export interface SyncBackup {
    id: number;
    createdAt: string;
    reason: "IMPORT" | "RESTORE";
    monthCount: number;
    contractCount: number;
}

export interface SyncBackupDetails {
    before: SyncPackage;
    after: SyncPackage;
}

export interface SyncReconciliation {
    local: SyncPackage;
    incoming: SyncPackage;
    renames: (SyncContractRename & { previousInitDate: string })[];
    removals: SyncContract[];
    deletedHere: SyncContract[];
    archivedMonths: string[];
}

export type ItemChangeKind = "added" | "removed" | "changed" | "same";

export interface FieldChange {
    label: string;
    from: string;
    to: string;
}

export interface ItemDiff<T> {
    kind: ItemChangeKind;
    local?: T;
    incoming?: T;
    changes: FieldChange[];
}

export type MonthStatus = "new" | "replace" | "same" | "local-only";

export interface MonthTotals {
    income: number;
    expense: number;
    receivable: number;
    balance: number;
}

export interface MonthDiff {
    year: number;
    month: number;
    status: MonthStatus;
    incomes: ItemDiff<SyncIncome>[];
    costs: ItemDiff<SyncCost>[];
    pjWorks: ItemDiff<SyncPjWork>[];
    before: MonthTotals;
    after: MonthTotals;
    added: number;
    removed: number;
    changed: number;
    unchanged: number;
}

export type ContractStatus = "added" | "changed" | "same" | "local-only";

export interface ContractDiff {
    key: string;
    status: ContractStatus;
    local?: SyncContract;
    incoming?: SyncContract;
    changes: FieldChange[];
}

export interface CategoryReassignment {
    description: string;
    from: string | null;
    to: string;
}

export interface CategoryDiff {
    newCategories: string[];
    reassigned: CategoryReassignment[];
}

export interface SyncDiff {
    contracts: ContractDiff[];
    months: MonthDiff[];
    newPeople: string[];
    categories: CategoryDiff;
}

export const PAIRING_TYPE = "cost-control-pair";

export interface SyncDevice {
    id: number;
    name: string;
    createdAt: string;
    lastSeenAt: string | null;
}

export interface SyncDeviceCreated {
    device: SyncDevice;
    token: string;
}

export interface SyncNetwork {
    addresses: string[];
    port: number;
    apiPath: string;
}

export interface SyncInbox {
    deviceName: string;
    receivedAt: string;
    data: SyncPackage;
}

export interface SyncPairingPayload {
    t: typeof PAIRING_TYPE;
    v: 1;
    name: string;
    token: string;
    urls: string[];
}

export const MERGE_FILE_FORMAT = "cost-control-merge";

export type MergeChoice = "computer" | "phone" | "both" | "fields";

export type MergeChoices = Record<string, MergeChoice>;

export type MergeSide = "computer" | "phone";

export interface MergeField {
    id: string;
    label: string;
    changes: FieldChange[];
    choice?: MergeSide;
}

export interface MergeEntry<T> {
    id: string;
    kind: Exclude<ItemChangeKind, "same">;
    computer?: T;
    phone?: T;
    changes: FieldChange[];
    choice?: MergeChoice;
    allowBoth: boolean;
    fields?: MergeField[];
}

export interface MergeContractEntry extends MergeEntry<SyncContract> {
    deletedOn?: "computer" | "phone";
}

export interface MergeCategoryEntry extends MergeEntry<string> {
    description: string;
}

export interface MergeMonth {
    year: number;
    month: number;
    incomes: MergeEntry<SyncIncome>[];
    costs: MergeEntry<SyncCost>[];
    pjWorks: MergeEntry<SyncPjWork>[];
    unchanged: number;
    totals: MonthTotals;
}

export interface MergeSideSummary {
    added: number;
    changed: number;
    removed: number;
}

export interface MergePlan {
    contracts: MergeContractEntry[];
    categories: MergeCategoryEntry[];
    months: MergeMonth[];
    pending: number;
    errors: string[];
    equal: boolean;
    merged: SyncPackage;
    computer: SyncImportInput;
    phone: SyncImportInput;
    summary: { computer: MergeSideSummary; phone: MergeSideSummary };
}

export interface SyncMergeInput {
    computer: SyncImportInput;
    device: SyncImportInput;
    deviceBase: SyncPackage;
}

export interface SyncPendingMerge {
    createdAt: string;
    base: SyncPackage;
    input: SyncImportInput;
}
