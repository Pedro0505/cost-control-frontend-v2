import { ReactNode, useEffect, useState } from "react";
import { CalendarClock, ChevronDown, CheckCircle2, FolderTree, Loader2, Plus, Receipt, Repeat, Settings2, Tags, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/shadcn/ui/dropdown-menu";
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
import { getAmountError, getPercentageError, parseDecimal } from "@/utils/form-utils";
import { CostDescriptionCombobox } from "@/components/forms/CostDescriptionCombobox";
import { CostDescriptionManagerDialog } from "@/components/costs/CostDescriptionManagerDialog";
import { refreshCostDescriptions, useCostDescriptions } from "@/hooks/use-cost-descriptions";
import { refreshCostCategories } from "@/hooks/use-cost-categories";
import { CostCategoryCombobox } from "@/components/forms/CostCategoryCombobox";
import { CostCategoryManagerDialog } from "@/components/costs/CostCategoryManagerDialog";
import { CostCategorySelection } from "@/types/cost-category";
import { categorySelectionOf, EMPTY_COST_CATEGORY, toCostCategoryPayload } from "@/utils/cost-category-utils";
import { CostDescriptionSelection } from "@/types/cost-description";
import { EMPTY_COST_DESCRIPTION, findEquivalentCostDescription, toCostDescriptionPayload } from "@/utils/cost-description-utils";
import { CostSharesSection } from "@/components/costs/CostSharesSection";
import { useCostSharesForm } from "@/hooks/use-cost-shares-form";
import { refreshCostSharePeople } from "@/hooks/use-cost-share-people";
import { CostSharePersonManagerDialog } from "@/components/costs/CostSharePersonManagerDialog";
import { resolveCostAmounts, toSharesPayload, validateShares } from "@/utils/cost-share-utils";
import { formatBRL, fromCents } from "@/utils/currency-utils";
import { nextMonthOf, shortMonthYearLabel, toIsoDate } from "@/utils/date-utils";

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

type CostField = "description" | "amount" | "percentage" | "referenceMonth" | "referenceYear" | "shares";
const COST_FIELDS: readonly CostField[] = ["description", "amount", "percentage", "referenceMonth", "referenceYear", "shares"];
const COST_FIELD_ALIASES: Partial<Record<string, CostField>> = { costDescriptionId: "description" };

type Props = {
    year: number;
    month: number;
    onSummaryUpdate: (summary: MoneySummary) => void;
};

const labelRow = "flex h-7 items-center";

export function CreateCostSection({ year, month, onSummaryUpdate }: Props) {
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
        if (percentageError || amountError || !sharesValidation.valid) return;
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
            });
        } catch (error) {
            handleFormApiError(error, COST_FIELDS, setApiErrors, COST_FIELD_ALIASES);
            return;
        }

        refreshCostDescriptions();
        refreshCostCategories();
        if (shares.rows.length > 0) refreshCostSharePeople();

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
        && sharesValidation.valid;

    const monthLabel = capitalize(months[form.referenceMonth - 1]?.label ?? "");
    const otherPeriod = form.referenceMonth !== month || form.referenceYear !== year;
    const hasDraft = !!form.description.name.trim() || !!form.amount || !!form.percentage || !!form.category.name.trim()
        || form.recurrent || form.paid || !!form.paymentDate || shares.rows.length > 0;

    const summary = (() => {
        if (isPercentage) {
            return form.percentage ? `${form.percentage}% da renda de ${monthLabel.toLowerCase()}` : null;
        }
        if (amounts.totalCents === null || amounts.totalCents === 0) return null;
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
        }));
        setApiErrors({});
        shares.reset();
    };

    const changeType = (calculationType: "FIXED" | "PERCENTAGE") => {
        if (calculationType === form.calculationType) return;
        setForm(prev => ({ ...prev, calculationType, amount: "", percentage: "" }));
        setApiErrors(prev => ({ ...prev, amount: undefined, percentage: undefined }));
        shares.setMode("TOTAL");
    };

    return (
        <section className="w-full bg-page">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
                <form
                    noValidate
                    onSubmit={(event) => {
                        event.preventDefault();
                        if (canSubmit) handleSubmit();
                    }}
                    className="overflow-hidden rounded-xl border bg-card shadow-sm"
                >
                    <header className="flex flex-col gap-4 border-b px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Receipt className="h-5 w-5" />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-gray-700 dark:text-slate-200">Adicionar novo gasto</h2>
                                <p className="text-sm text-muted-foreground">
                                    Lançando em <span className="font-medium text-foreground">{monthLabel} de {form.referenceYear}</span>
                                    {otherPeriod && <span className="ml-1 text-amber-600 dark:text-amber-400">(fora do mês exibido)</span>}
                                </p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <ImportRecurrentModal year={year} month={month} />
                            <DropdownMenu modal={false}>
                                <DropdownMenuTrigger asChild>
                                    <Button type="button" variant="outline" className="gap-2">
                                        <Settings2 className="h-4 w-4" /> Gerenciar <ChevronDown className="h-4 w-4 opacity-60" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-52">
                                    <DropdownMenuItem onSelect={() => setManager("categories")} className="gap-2">
                                        <FolderTree className="h-4 w-4" /> Categorias
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onSelect={() => setManager("descriptions")} className="gap-2">
                                        <Tags className="h-4 w-4" /> Descrições
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onSelect={() => setManager("people")} className="gap-2">
                                        <Users className="h-4 w-4" /> Pessoas
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </header>

                    <div className="space-y-6 px-5 py-6 sm:px-8">
                        <div className="grid grid-cols-1 gap-x-6 gap-y-5 lg:grid-cols-12">
                            <div className="space-y-1.5 lg:col-span-5">
                                <div className={labelRow}><Label htmlFor="description">Descrição</Label></div>
                                <CostDescriptionCombobox
                                    id="description"
                                    value={form.description}
                                    invalid={!!apiErrors.description}
                                    onChange={handleDescriptionChange}
                                />
                                <FieldError message={apiErrors.description} />
                            </div>

                            <div className="space-y-1.5 lg:col-span-4">
                                <div className={labelRow}>
                                    <Label htmlFor="category">
                                        Categoria <span className="font-normal text-muted-foreground">(opcional)</span>
                                    </Label>
                                </div>
                                <CostCategoryCombobox
                                    id="category"
                                    value={form.category}
                                    onChange={(category) => setForm(prev => ({ ...prev, category }))}
                                />
                                <p className="text-xs text-muted-foreground">Aplicada a todos os meses com esta descrição.</p>
                            </div>

                            <div className="space-y-1.5 lg:col-span-3">
                                <div className={labelRow}><Label>Mês de referência</Label></div>
                                <div className="flex gap-2">
                                    <Select
                                        value={form.referenceMonth.toString()}
                                        onValueChange={(v) => setForm(prev => ({ ...prev, referenceMonth: Number(v) }))}
                                    >
                                        <SelectTrigger className="flex-1" aria-label="Mês"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            {months.map((m) => (
                                                <SelectItem key={m.value} value={m.value.toString()}>{capitalize(m.label)}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Select
                                        value={form.referenceYear.toString()}
                                        onValueChange={(v) => setForm(prev => ({ ...prev, referenceYear: Number(v) }))}
                                    >
                                        <SelectTrigger className="w-24" aria-label="Ano"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            {years.map((y) => (
                                                <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="space-y-1.5 lg:col-span-4">
                                <div className={cn(labelRow, "justify-between gap-3")}>
                                    <Label htmlFor="cost-value">
                                        {isPercentage ? "Percentual da renda" : ownMode ? "Sua parte" : "Valor"}
                                    </Label>
                                    <div className="inline-flex rounded-md border p-0.5" role="radiogroup" aria-label="Tipo de valor">
                                        {(["FIXED", "PERCENTAGE"] as const).map((type) => (
                                            <button
                                                key={type}
                                                type="button"
                                                role="radio"
                                                aria-checked={form.calculationType === type}
                                                onClick={() => changeType(type)}
                                                className={cn(
                                                    "rounded px-2.5 py-1 text-xs font-medium transition-colors",
                                                    form.calculationType === type
                                                        ? "bg-primary text-primary-foreground shadow-sm"
                                                        : "text-muted-foreground hover:text-foreground"
                                                )}
                                            >
                                                {type === "FIXED" ? "R$ Fixo" : "% Percentual"}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="relative">
                                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                                        {isPercentage ? "%" : "R$"}
                                    </span>
                                    <Input
                                        id="cost-value"
                                        type="text"
                                        inputMode="decimal"
                                        placeholder={isPercentage ? "0" : "0,00"}
                                        value={isPercentage ? form.percentage : form.amount}
                                        onChange={(e) => handleValueChange(e.target.value)}
                                        aria-invalid={!!valueError || undefined}
                                        className={cn("pl-10 tabular-nums", valueError && "border-red-500 focus-visible:ring-red-500")}
                                    />
                                </div>
                                {valueError
                                    ? <FieldError message={valueError} />
                                    : <p className="text-xs text-muted-foreground">
                                        {isPercentage ? "Calculado sobre a renda do mês." : "Ex.: 1.234,56"}
                                    </p>}
                            </div>

                            <PaymentDateField
                                className="lg:col-span-3"
                                value={form.paymentDate}
                                referenceYear={form.referenceYear}
                                referenceMonth={form.referenceMonth}
                                onChange={(paymentDate) => setForm(prev => ({ ...prev, paymentDate }))}
                            />

                            <OptionField
                                id="recurrent"
                                className="lg:col-span-3"
                                icon={<Repeat className="h-4 w-4" />}
                                title="Recorrente"
                                text="Repetir nos próximos meses"
                                hint="Entra na transferência de recorrentes."
                                checked={form.recurrent}
                                onChange={(recurrent) => setForm(prev => ({ ...prev, recurrent }))}
                            />

                            <OptionField
                                id="paid"
                                className="lg:col-span-2"
                                icon={<CheckCircle2 className="h-4 w-4" />}
                                title="Pagamento"
                                text="Já está pago"
                                hint="Quitado neste mês."
                                checked={form.paid}
                                onChange={(paid) => setForm(prev => ({ ...prev, paid }))}
                            />
                        </div>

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

                    <footer className="flex flex-col gap-3 border-t bg-muted/30 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                        <p className="text-sm text-muted-foreground" aria-live="polite">
                            {summary
                                ? <span className="font-medium tabular-nums text-foreground">{summary}</span>
                                : "Preencha a descrição e o valor para adicionar."}
                        </p>
                        <div className="flex gap-2 sm:justify-end">
                            <Button type="button" variant="ghost" onClick={clearForm} disabled={loading || !hasDraft}>
                                Limpar
                            </Button>
                            <Button type="submit" disabled={!canSubmit} className="flex-1 gap-2 sm:flex-none sm:px-6">
                                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                                {loading ? "Salvando..." : "Adicionar gasto"}
                            </Button>
                        </div>
                    </footer>
                </form>
            </div>

            <CostCategoryManagerDialog open={manager === "categories"} onOpenChange={(open) => !open && setManager(null)} />
            <CostDescriptionManagerDialog open={manager === "descriptions"} onOpenChange={(open) => !open && setManager(null)} />
            <CostSharePersonManagerDialog open={manager === "people"} onOpenChange={(open) => !open && setManager(null)} />
        </section>
    );
}

function PaymentDateField({ className, value, referenceYear, referenceMonth, onChange }: {
    className?: string;
    value: string;
    referenceYear: number;
    referenceMonth: number;
    onChange: (value: string) => void;
}) {
    const next = nextMonthOf(referenceYear, referenceMonth);
    const hint = value
        ? `Aparece em ${shortMonthYearLabel(Number(value.slice(0, 4)), Number(value.slice(5, 7)))} na visão por pagamento.`
        : "Vazio: pago no próprio mês do gasto.";
    return (
        <div className={cn("space-y-1.5", className)}>
            <div className={cn(labelRow, "justify-between gap-2")}>
                <Label htmlFor="payment-date" className="flex items-center gap-1.5">
                    <CalendarClock className={cn("h-4 w-4 text-muted-foreground", value && "text-primary")} />
                    Data de pagamento
                </Label>
                <button
                    type="button"
                    onClick={() => onChange(value ? "" : toIsoDate(next.year, next.month, new Date().getDate()))}
                    className="text-xs font-medium text-primary hover:underline"
                >
                    {value ? "Limpar" : "Mês seguinte"}
                </button>
            </div>
            <Input
                id="payment-date"
                type="date"
                value={value}
                onChange={(event) => onChange(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
    );
}

function OptionField({ id, className, icon, title, text, hint, checked, onChange }: {
    id: string;
    className?: string;
    icon: ReactNode;
    title: string;
    text: string;
    hint: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
}) {
    return (
        <div className={cn("space-y-1.5", className)}>
            <div className={labelRow}>
                <Label htmlFor={id} className="flex items-center gap-1.5">
                    <span className={cn("text-muted-foreground", checked && "text-primary")}>{icon}</span>
                    {title}
                </Label>
            </div>
            <label
                htmlFor={id}
                className={cn(
                    "flex h-9 cursor-pointer items-center gap-2.5 rounded-md border border-input px-3 text-sm shadow-sm transition-colors hover:bg-muted/40",
                    checked && "border-primary/60 bg-primary/5 hover:bg-primary/10"
                )}
            >
                <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(!!v)} />
                <span className="truncate">{text}</span>
            </label>
            <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
    );
}
