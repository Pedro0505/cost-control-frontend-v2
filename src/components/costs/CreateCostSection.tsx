import { calculationTypeLabels } from "@/types/cost";
import { useEffect, useState } from "react";
import { useCreateCost } from "@/hooks/use-create-cost";
import { MoneySummary } from "@/types/money-summary";
import { Button } from "@/shadcn/ui/button";
import { Input } from "@/shadcn/ui/input";
import { Label } from "@/shadcn/ui/label";
import { Checkbox } from "@/shadcn/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shadcn/ui/select";
import { ImportRecurrentModal } from "./ImportRecurrentModal";
import { FieldError } from "@/components/forms/FieldError";
import { handleFormApiError } from "@/utils/error-handler";
import { getPercentageError } from "@/utils/form-utils";
import { CostDescriptionCombobox } from "@/components/forms/CostDescriptionCombobox";
import { CostDescriptionManagerDialog } from "@/components/costs/CostDescriptionManagerDialog";
import { refreshCostDescriptions } from "@/hooks/use-cost-descriptions";
import { CostDescriptionSelection } from "@/types/cost-description";
import { EMPTY_COST_DESCRIPTION, toCostDescriptionPayload } from "@/utils/cost-description-utils";
import { CostSharesSection } from "@/components/costs/CostSharesSection";
import { useCostSharesForm } from "@/hooks/use-cost-shares-form";
import { refreshCostSharePeople } from "@/hooks/use-cost-share-people";
import { CostSharePersonManagerDialog } from "@/components/costs/CostSharePersonManagerDialog";
import { resolveCostAmounts, toSharesPayload, validateShares } from "@/utils/cost-share-utils";
import { fromCents } from "@/utils/currency-utils";

type CostField = "description" | "amount" | "percentage" | "referenceMonth" | "referenceYear" | "shares";
const COST_FIELDS: readonly CostField[] = ["description", "amount", "percentage", "referenceMonth", "referenceYear", "shares"];
const COST_FIELD_ALIASES: Partial<Record<string, CostField>> = { costDescriptionId: "description" };

type Props = {
    year: number;
    month: number;
    onSummaryUpdate: (summary: MoneySummary) => void;
};

export function CreateCostSection({ year, month, onSummaryUpdate }: Props) {
    const { execute, loading } = useCreateCost();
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
        amount: "" as string | number,
        recurrent: false,
        paid: false,
        calculationType: "FIXED" as "FIXED" | "PERCENTAGE",
        percentage: "" as string | number,
    });

    useEffect(() => {
        setForm(prev => ({ ...prev, referenceMonth: month, referenceYear: year }));
    }, [year, month]);

    const [apiErrors, setApiErrors] = useState<Partial<Record<CostField, string>>>({});

    const isPercentage = form.calculationType === "PERCENTAGE";
    const percentageError = isPercentage ? getPercentageError(form.percentage.toString()) : undefined;
    const valueError = isPercentage ? (percentageError ?? apiErrors.percentage) : apiErrors.amount;
    const ownMode = !isPercentage && shares.mode === "OWN";
    const amounts = resolveCostAmounts(isPercentage ? "" : String(form.amount), shares.rows, ownMode ? "OWN" : "TOTAL");
    const sharesValidation = validateShares(shares.rows, amounts.totalCents);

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
        if (percentageError || !sharesValidation.valid) return;
        setApiErrors({});

        let response;
        try {
            response = await execute({
                referenceMonth: form.referenceMonth,
                referenceYear: form.referenceYear,
                ...toCostDescriptionPayload(form.description),
                recurrent: form.recurrent,
                paid: form.paid,
                calculationType: form.calculationType,
                percentage: isPercentage ? Number(form.percentage.toString().replace(',', '.')) : 0,
                amount: !isPercentage ? fromCents(amounts.totalCents ?? 0) : 0,
                ...(shares.rows.length > 0 ? { shares: toSharesPayload(shares.rows) } : {}),
            });
        } catch (error) {
            handleFormApiError(error, COST_FIELDS, setApiErrors, COST_FIELD_ALIASES);
            return;
        }

        refreshCostDescriptions();
        if (shares.rows.length > 0) refreshCostSharePeople();

        if (form.referenceMonth === month && form.referenceYear === year) {
            onSummaryUpdate(response.moneySummary);
        }

        setForm((prev) => ({
            ...prev,
            description: EMPTY_COST_DESCRIPTION,
            amount: "",
            percentage: "",
            recurrent: false,
            paid: false,
        }));
        shares.reset();
    }

    return (
        <section className="w-full bg-page">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
                <div className="bg-card rounded-xl shadow-sm border px-4 py-8 sm:px-8 sm:py-10">

                    <div className="mb-10 flex flex-col items-center gap-4 xl:grid xl:grid-cols-[1fr_auto_1fr]">
                        <div className="hidden xl:block" />
                        <h2 className="text-center text-xl font-bold text-gray-700 dark:text-slate-200">
                            Adicionar Novo Gasto
                        </h2>
                        <div className="flex flex-wrap justify-center gap-2 xl:justify-end">
                            <CostDescriptionManagerDialog />
                            <CostSharePersonManagerDialog />
                            <ImportRecurrentModal year={year} month={month} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                        <div className="md:col-span-2 space-y-2">
                            <Label>Mês</Label>
                            <Select
                                value={form.referenceMonth.toString()}
                                onValueChange={(v) => setForm({ ...form, referenceMonth: Number(v) })}
                            >
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {months.map((m) => (
                                        <SelectItem key={m.value} value={m.value.toString()}>
                                            {m.label.charAt(0).toUpperCase() + m.label.slice(1)}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="md:col-span-2 space-y-2">
                            <Label>Ano</Label>
                            <Select
                                value={form.referenceYear.toString()}
                                onValueChange={(v) => setForm({ ...form, referenceYear: Number(v) })}
                            >
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {years.map((y) => (
                                        <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="md:col-span-4 space-y-2">
                            <Label htmlFor="description">Descrição</Label>
                            <CostDescriptionCombobox
                                id="description"
                                value={form.description}
                                invalid={!!apiErrors.description}
                                onChange={(description) => { setForm(prev => ({ ...prev, description })); setApiErrors(prev => ({ ...prev, description: undefined })); }}
                            />
                            <FieldError message={apiErrors.description} />
                        </div>

                        <div className="md:col-span-2 space-y-2">
                            <Label>Tipo</Label>
                            <Select
                                value={form.calculationType}
                                onValueChange={(v: "FIXED" | "PERCENTAGE") => { setForm({ ...form, calculationType: v, amount: "", percentage: "" }); shares.setMode("TOTAL"); }}
                            >
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="FIXED">{calculationTypeLabels.FIXED}</SelectItem>
                                    <SelectItem value="PERCENTAGE">{calculationTypeLabels.PERCENTAGE}</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="md:col-span-2 space-y-2">
                            <Label>{isPercentage ? "Porcentagem (%)" : ownMode ? "Sua parte (R$)" : "Valor (R$)"}</Label>
                            <Input
                                type="text"
                                placeholder="0.00"
                                value={isPercentage ? form.percentage : form.amount}
                                onChange={(e) => handleValueChange(e.target.value)}
                            />
                            <FieldError message={valueError} />
                        </div>

                        <div className="md:col-span-12 flex justify-center gap-10 py-4">
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="recurrent"
                                    checked={form.recurrent}
                                    onCheckedChange={(v) => setForm({ ...form, recurrent: !!v })}
                                />
                                <Label htmlFor="recurrent" className="cursor-pointer">Recorrente</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="paid"
                                    checked={form.paid}
                                    onCheckedChange={(v) => setForm({ ...form, paid: !!v })}
                                />
                                <Label htmlFor="paid" className="cursor-pointer">Já está pago</Label>
                            </div>
                        </div>

                        <div className="md:col-span-12">
                            <CostSharesSection
                                form={shares}
                                amounts={amounts}
                                validation={sharesValidation}
                                amountInput={String(form.amount)}
                                onAmountInputChange={(amount) => setForm(prev => ({ ...prev, amount }))}
                                allowOwnMode={!isPercentage}
                                totalHint={isPercentage ? "Calculado pela porcentagem" : undefined}
                                apiError={apiErrors.shares}
                                disabled={loading}
                            />
                        </div>
                    </div>

                    <div className="flex justify-center mt-6">
                        <Button
                            onClick={handleSubmit}
                            disabled={loading || !form.description.name.trim() || (!form.amount && !form.percentage) || !!percentageError || !sharesValidation.valid}
                            className="px-20 py-6 text-base font-bold"
                        >
                            {loading ? "Salvando..." : "Adicionar Gasto"}
                        </Button>
                    </div>
                </div>
            </div>
        </section>
    );
}
