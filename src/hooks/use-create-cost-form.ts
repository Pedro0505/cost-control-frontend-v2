import { useEffect, useState } from "react";
import { useCreateCost } from "@/hooks/use-create-cost";
import { MoneySummary } from "@/types/money-summary";
import { handleFormApiError } from "@/utils/error-handler";
import { getAmountError, getPercentageError, parseDecimal } from "@/utils/form-utils";
import { refreshCostDescriptions, useCostDescriptions } from "@/hooks/use-cost-descriptions";
import { refreshCostCategories } from "@/hooks/use-cost-categories";
import { CostCategorySelection } from "@/types/cost-category";
import { categorySelectionOf, EMPTY_COST_CATEGORY, toCostCategoryPayload } from "@/utils/cost-category-utils";
import { CostDescriptionSelection } from "@/types/cost-description";
import { EMPTY_COST_DESCRIPTION, findEquivalentCostDescription, toCostDescriptionPayload } from "@/utils/cost-description-utils";
import { useCostSharesForm } from "@/hooks/use-cost-shares-form";
import { refreshCostSharePeople } from "@/hooks/use-cost-share-people";
import { resolveCostAmounts, toSharesPayload, validateShares } from "@/utils/cost-share-utils";
import { formatBRL, fromCents } from "@/utils/currency-utils";
import { invalidateData } from "@/lib/data-invalidation";
import { installmentsSummary, MAX_INSTALLMENTS, parseInstallments } from "@/utils/installment-utils";

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

type CostField = "description" | "amount" | "percentage" | "referenceMonth" | "referenceYear" | "shares" | "installments";
const COST_FIELDS: readonly CostField[] = ["description", "amount", "percentage", "referenceMonth", "referenceYear", "shares", "installments"];
const COST_FIELD_ALIASES: Partial<Record<string, CostField>> = { costDescriptionId: "description" };

type Options = {
    year: number;
    month: number;
    onSummaryUpdate: (summary: MoneySummary) => void;
};

export function useCreateCostForm({ year, month, onSummaryUpdate }: Options) {
    const { execute, loading } = useCreateCost();
    const { items: descriptions } = useCostDescriptions();
    const shares = useCostSharesForm();

    const currentYear = new Date().getFullYear();
    const baseYears = Array.from({ length: 11 }, (_, i) => currentYear - 1 + i);
    const years = baseYears.includes(year) ? baseYears : [...baseYears, year].sort((a, b) => a - b);
    const months = Array.from({ length: 12 }, (_, i) => ({
        value: i + 1,
        label: new Date(0, i).toLocaleString("pt-BR", { month: "long" }),
    }));

    const [form, setForm] = useState({
        referenceMonth: month,
        referenceYear: year,
        description: EMPTY_COST_DESCRIPTION as CostDescriptionSelection,
        category: EMPTY_COST_CATEGORY as CostCategorySelection,
        amount: "" as string | number,
        recurrent: false,
        paid: false,
        paymentDate: "",
        calculationType: "FIXED" as "FIXED" | "PERCENTAGE",
        percentage: "" as string | number,
        installments: "",
    });

    useEffect(() => {
        setForm(prev => ({ ...prev, referenceMonth: month, referenceYear: year }));
    }, [year, month]);

    const [manager, setManager] = useState<"categories" | "descriptions" | "people" | null>(null);
    const [apiErrors, setApiErrors] = useState<Partial<Record<CostField, string>>>({});

    const isPercentage = form.calculationType === "PERCENTAGE";
    const percentageError = isPercentage ? getPercentageError(form.percentage.toString()) : undefined;
    const amountError = isPercentage ? undefined : getAmountError(String(form.amount));
    const valueError = isPercentage ? (percentageError ?? apiErrors.percentage) : (amountError ?? apiErrors.amount);
    const installments = isPercentage || form.recurrent ? 1 : parseInstallments(form.installments);
    const installmentsError = installments === null
        ? `Use de 2 a ${MAX_INSTALLMENTS} parcelas.`
        : apiErrors.installments;
    const ownMode = !isPercentage && shares.mode === "OWN";
    const amounts = resolveCostAmounts(isPercentage ? "" : String(form.amount), shares.rows, ownMode ? "OWN" : "TOTAL");
    const sharesValidation = validateShares(shares.rows, amounts.totalCents);

    const handleDescriptionChange = (description: CostDescriptionSelection) => {
        const known = description.id !== null
            ? descriptions.find(item => item.id === description.id)
            : findEquivalentCostDescription(descriptions, description.name);
        setForm(prev => ({
            ...prev,
            description,
            category: known ? categorySelectionOf(known.costCategoryId, known.costCategoryName) : prev.category
        }));
        setApiErrors(prev => ({ ...prev, description: undefined }));
    };

    const handleValueChange = (val: string) => {
        const cleanVal = val.replace(/[^0-9.,]/g, '');
        setApiErrors(prev => ({ ...prev, amount: undefined, percentage: undefined }));
        if (isPercentage) {
            setForm({ ...form, percentage: cleanVal, amount: "" });
        } else {
            setForm({ ...form, amount: cleanVal, percentage: "" });
        }
    };

    async function handleSubmit() {
        if (percentageError || amountError || installments === null || !sharesValidation.valid) return;
        setApiErrors({});

        let response;
        try {
            response = await execute({
                referenceMonth: form.referenceMonth,
                referenceYear: form.referenceYear,
                ...toCostDescriptionPayload(form.description),
                ...toCostCategoryPayload(form.category),
                recurrent: form.recurrent,
                paid: form.paid,
                paymentDate: form.paymentDate || null,
                calculationType: form.calculationType,
                percentage: isPercentage ? parseDecimal(form.percentage.toString()) ?? 0 : 0,
                amount: !isPercentage ? fromCents(amounts.totalCents ?? 0) : 0,
                ...(shares.rows.length > 0 ? { shares: toSharesPayload(shares.rows) } : {}),
                ...(installments > 1 ? { installments } : {}),
            });
        } catch (error) {
            handleFormApiError(error, COST_FIELDS, setApiErrors, COST_FIELD_ALIASES);
            return;
        }

        refreshCostDescriptions();
        refreshCostCategories();
        if (shares.rows.length > 0) refreshCostSharePeople();

        if (installments > 1) invalidateData("costs", "financial-balance", "periods");

        if (form.referenceMonth === month && form.referenceYear === year) {
            onSummaryUpdate(response.moneySummary);
        }

        clearForm();
    }

    const canSubmit = !loading
        && !!form.description.name.trim()
        && !!(isPercentage ? form.percentage : form.amount)
        && !percentageError
        && !amountError
        && installments !== null
        && sharesValidation.valid;

    const monthLabel = capitalize(months[form.referenceMonth - 1]?.label ?? "");
    const otherPeriod = form.referenceMonth !== month || form.referenceYear !== year;
    const hasDraft = !!form.description.name.trim() || !!form.amount || !!form.percentage || !!form.category.name.trim()
        || form.recurrent || form.paid || !!form.paymentDate || !!form.installments || shares.rows.length > 0;

    const summary = (() => {
        if (isPercentage) {
            return form.percentage ? `${form.percentage}% da renda de ${monthLabel.toLowerCase()}` : null;
        }
        if (amounts.totalCents === null || amounts.totalCents === 0) return null;
        if (installments !== null && installments > 1) {
            return installmentsSummary(amounts.totalCents, installments, form.referenceYear, form.referenceMonth);
        }
        if (shares.rows.length === 0) return `Total ${formatBRL(fromCents(amounts.totalCents))}`;
        return `Total ${formatBRL(fromCents(amounts.totalCents))} · sua parte ${formatBRL(fromCents(amounts.ownCents ?? 0))}`;
    })();

    const clearForm = () => {
        setForm(prev => ({
            ...prev,
            description: EMPTY_COST_DESCRIPTION,
            category: EMPTY_COST_CATEGORY,
            amount: "",
            percentage: "",
            recurrent: false,
            paid: false,
            paymentDate: "",
            installments: "",
        }));
        setApiErrors({});
        shares.reset();
    };

    const changeType = (calculationType: "FIXED" | "PERCENTAGE") => {
        if (calculationType === form.calculationType) return;
        setForm(prev => ({ ...prev, calculationType, amount: "", percentage: "", installments: "" }));
        setApiErrors(prev => ({ ...prev, amount: undefined, percentage: undefined }));
        shares.setMode("TOTAL");
    };

    return { amounts, apiErrors, canSubmit, changeType, clearForm, form, handleDescriptionChange, handleSubmit, handleValueChange, hasDraft, installments, installmentsError, isPercentage, loading, manager, monthLabel, months, otherPeriod, ownMode, setForm, setManager, shares, sharesValidation, summary, valueError, years };
}
