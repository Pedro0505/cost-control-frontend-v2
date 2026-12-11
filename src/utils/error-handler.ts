import { AxiosError } from "axios";
import { toast } from "sonner";
import { DeletedContractConflict } from "@/types/contract";

export interface ErrorResponse {
    message: string;
    status: number;
    timestamp?: number;
    code?: string;
}

export const DELETED_CONTRACT_DATA = "DELETED_CONTRACT_DATA";

export const handleApiError = (error: unknown) => {
    const axiosError = error as AxiosError<ErrorResponse>;

    const errorMessage = axiosError.response?.data?.message || "Ocorreu um erro inesperado.";
    const status = axiosError.response?.status;

    console.error(`[API Error ${status}]:`, errorMessage);

    toast.error("Erro na Operação", {
        description: errorMessage,
    });
};

export const showErrorMessage = (message: string) => {
    toast.error("Erro na Operação", { description: message });
};

export const getApiErrorMessage = (error: unknown, fallback = "Ocorreu um erro inesperado."): string => {
    const axiosError = error as AxiosError<ErrorResponse>;
    return axiosError?.response?.data?.message || fallback;
};

export const getApiErrorStatus = (error: unknown): number | undefined => {
    return (error as AxiosError)?.response?.status;
};

export const isDeletedContractConflict = (error: unknown): boolean => {
    const axiosError = error as AxiosError<ErrorResponse>;
    return axiosError?.response?.status === 409 && axiosError.response.data?.code === DELETED_CONTRACT_DATA;
};

export const getDeletedContractConflict = (error: unknown): DeletedContractConflict | null => {
    if (!isDeletedContractConflict(error)) return null;
    return (error as AxiosError<DeletedContractConflict>).response!.data;
};

export const parseValidationMessage = (message: string): Record<string, string> | null => {
    const result: Record<string, string> = {};
    const parts = message.split("; ").map(part => part.trim()).filter(Boolean);

    for (const part of parts) {
        const separator = part.indexOf(": ");
        if (separator <= 0) return null;
        const field = part.slice(0, separator).trim();
        const fieldMessage = part.slice(separator + 2).trim();
        if (!field || /\s/.test(field) || !fieldMessage) return null;
        result[field] = result[field] ? `${result[field]} ${fieldMessage}` : fieldMessage;
    }

    return parts.length > 0 ? result : null;
};

export interface FormApiErrors<F extends string> {
    fieldErrors: Partial<Record<F, string>>;
    message: string | null;
}

export const extractFormApiErrors = <F extends string>(
    error: unknown,
    fields: readonly F[],
    aliases: Partial<Record<string, F>> = {}
): FormApiErrors<F> => {
    const message = getApiErrorMessage(error);

    if (getApiErrorStatus(error) !== 400) {
        return { fieldErrors: {}, message };
    }

    const parsed = parseValidationMessage(message);
    if (!parsed) {
        return { fieldErrors: {}, message };
    }

    const fieldErrors: Partial<Record<F, string>> = {};
    let unmapped = false;

    for (const [field, fieldMessage] of Object.entries(parsed)) {
        const baseField = field.split(/[.[]/)[0];
        const target = (fields as readonly string[]).includes(field)
            ? (field as F)
            : aliases[field] ?? ((fields as readonly string[]).includes(baseField) ? (baseField as F) : aliases[baseField]);
        if (target) {
            fieldErrors[target] = fieldMessage;
        } else {
            unmapped = true;
        }
    }

    return { fieldErrors, message: unmapped ? message : null };
};

export const handleFormApiError = <F extends string>(
    error: unknown,
    fields: readonly F[],
    setErrors: (errors: Partial<Record<F, string>>) => void,
    aliases: Partial<Record<string, F>> = {}
) => {
    const { fieldErrors, message } = extractFormApiErrors(error, fields, aliases);
    setErrors(fieldErrors);
    if (message) showErrorMessage(message);
};
