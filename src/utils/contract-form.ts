import { ContractKind, SaveContractRequest, ContractResponseDTO } from "@/types/contract";
import { parseDecimal, todayIsoDate } from "@/utils/form-utils";

export interface ContractFormValues {
    hourlyRate: string;
    netSalary: string;
    grossSalary: string;
    contractInitDate: string;
    contractEndDate: string;
}

export type ContractFormField = keyof ContractFormValues;

export type ContractFormErrors = Partial<Record<ContractFormField, string>>;

export const CONTRACT_FORM_FIELDS: readonly ContractFormField[] = [
    "hourlyRate",
    "netSalary",
    "grossSalary",
    "contractInitDate",
    "contractEndDate"
];

export const CONTRACT_FIELD_ALIASES: Partial<Record<string, ContractFormField>> = {
    initDate: "contractInitDate",
    endDate: "contractEndDate"
};

export const emptyContractForm = (): ContractFormValues => ({
    hourlyRate: "",
    netSalary: "",
    grossSalary: "",
    contractInitDate: todayIsoDate(),
    contractEndDate: ""
});

const toInput = (value: number | null) => (value == null ? "" : String(value).replace(".", ","));

export const contractToForm = (contract: ContractResponseDTO): ContractFormValues => ({
    hourlyRate: toInput(contract.hourlyRate),
    netSalary: toInput(contract.netSalary),
    grossSalary: toInput(contract.grossSalary),
    contractInitDate: contract.initDate,
    contractEndDate: contract.endDate ?? ""
});

const validatePositive = (value: string, label: string): string | undefined => {
    const parsed = parseDecimal(value);
    if (parsed === null) return `Informe ${label}.`;
    if (Number.isNaN(parsed)) return "Valor inválido.";
    if (parsed <= 0) return "O valor deve ser maior que zero.";
    return undefined;
};

export const validateContractForm = (kind: ContractKind, values: ContractFormValues): ContractFormErrors => {
    const errors: ContractFormErrors = {};

    if (kind === "PJ") {
        errors.hourlyRate = validatePositive(values.hourlyRate, "o valor da hora");
    } else {
        errors.grossSalary = validatePositive(values.grossSalary, "o salário bruto");
        errors.netSalary = validatePositive(values.netSalary, "o salário líquido");
    }

    if (!values.contractInitDate) {
        errors.contractInitDate = "Informe a data de início.";
    }

    if (values.contractInitDate && values.contractEndDate && values.contractEndDate < values.contractInitDate) {
        errors.contractEndDate = "A data final do contrato não pode ser anterior à data inicial.";
    }

    return Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as ContractFormErrors;
};

export const buildContractRequest = (kind: ContractKind, values: ContractFormValues, id?: number): SaveContractRequest => {
    const base = {
        contractInitDate: values.contractInitDate,
        contractEndDate: values.contractEndDate || null
    };

    if (kind === "PJ") {
        return { kind, id, body: { ...base, hourlyRate: parseDecimal(values.hourlyRate)! } };
    }

    return {
        kind,
        id,
        body: {
            ...base,
            netSalary: parseDecimal(values.netSalary)!,
            grossSalary: parseDecimal(values.grossSalary)!
        }
    };
};
