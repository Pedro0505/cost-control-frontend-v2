export type ContractKind = "PJ" | "CLT";

export type DeletedDataAction = "REUSE" | "DISCARD";

export interface ContractResponseDTO {
    id: number;
    initDate: string;
    endDate: string | null;
    contractType: ContractKind;
    hourlyRate: number | null;
    grossSalary: number | null;
    netSalary: number | null;
}

export interface PageResponse<T> {
    content: T[];
    totalPages: number;
    totalElements: number;
    size: number;
    number: number;
}

export interface BaseContractRequest {
    contractInitDate: string;
    contractEndDate: string | null;
}

export interface PjContractInputCreateDTO extends BaseContractRequest {
    hourlyRate: number;
}

export interface CltContractRequest extends BaseContractRequest {
    netSalary: number;
    grossSalary: number;
}

export type SaveContractRequest =
    | { kind: "PJ"; id?: number; body: PjContractInputCreateDTO }
    | { kind: "CLT"; id?: number; body: CltContractRequest };

export interface DeletedContractSummary {
    id: number;
    contractType: ContractKind;
    initDate: string;
    endDate: string | null;
    incomes: number;
    costs: number;
}

export interface DeletedContractConflict {
    message: string;
    status: number;
    code: "DELETED_CONTRACT_DATA";
    deletedContracts: DeletedContractSummary[];
    options: DeletedDataAction[];
}
