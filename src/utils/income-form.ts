import { ContractType, CreateIncomeInput, Income, UpdateIncomeInput } from "@/types/income";
import { isIsoDate, monthBounds, parseDecimal, todayIsoDate } from "@/utils/form-utils";
import { allMonths } from "@/utils/date-utils";

export const buildIncomeDescription = (contractType: ContractType, referenceDate: string): string => {
    if (!isIsoDate(referenceDate)) return `Contrato ${contractType}`;
    const [year, month] = referenceDate.split("-").map(Number);
    return `Contrato ${contractType} ${allMonths[month - 1].month_name}/${year}`;
};

export interface IncomeFormValues {
    contractType: ContractType;
    description: string;
    amount: string;
    referenceDate: string;
    businessDays: string;
}

export type IncomeFormField = keyof IncomeFormValues;

export type IncomeFormErrors = Partial<Record<IncomeFormField, string>>;

export const INCOME_FORM_FIELDS: readonly IncomeFormField[] = [
    "contractType",
    "description",
    "amount",
    "referenceDate",
    "businessDays"
];

export const emptyIncomeForm = (contractType: ContractType = "PJ"): IncomeFormValues => {
    const referenceDate = todayIsoDate();
    return {
        contractType,
        description: buildIncomeDescription(contractType, referenceDate),
        amount: "",
        referenceDate,
        businessDays: ""
    };
};

export const incomeToForm = (income: Income): IncomeFormValues => ({
    contractType: income.contractType,
    description: income.description,
    amount: String(income.amount).replace(".", ","),
    referenceDate: income.referenceDate,
    businessDays: income.businessDays != null ? String(income.businessDays) : ""
});

export const parseBusinessDays = (value: string): number | null => (value.trim() ? Number(value) : null);

export const validateBusinessDays = (value: string): string | undefined => {
    const parsed = parseBusinessDays(value);
    if (parsed === null) return undefined;
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 31) return "Informe um valor entre 1 e 31.";
    return undefined;
};

export const validateIncomeForm = (values: IncomeFormValues, originalDate?: string): IncomeFormErrors => {
    const errors: IncomeFormErrors = {};

    if (!values.description.trim()) {
        errors.description = "Informe a descrição.";
    }

    if (!isIsoDate(values.referenceDate)) {
        errors.referenceDate = "Informe a data.";
    } else if (originalDate) {
        const { min, max } = monthBounds(originalDate);
        if (values.referenceDate < min || values.referenceDate > max) {
            errors.referenceDate = "Para mudar o mês da renda, exclua-a e crie uma nova.";
        }
    }

    const amount = parseDecimal(values.amount);
    if (amount !== null && (Number.isNaN(amount) || amount < 0)) {
        errors.amount = "Informe um valor maior ou igual a zero.";
    }

    if (values.contractType === "PJ") {
        const businessDaysError = validateBusinessDays(values.businessDays);
        if (businessDaysError) errors.businessDays = businessDaysError;
    }

    return errors;
};

const commonBody = (values: IncomeFormValues) => ({
    description: values.description.trim(),
    referenceDate: values.referenceDate,
    amount: parseDecimal(values.amount),
    businessDays: values.contractType === "PJ" ? parseBusinessDays(values.businessDays) : null
});

export const buildCreateIncomeInput = (values: IncomeFormValues): CreateIncomeInput => ({
    ...commonBody(values),
    contractType: values.contractType
});

export const buildUpdateIncomeInput = (values: IncomeFormValues): UpdateIncomeInput => commonBody(values);
