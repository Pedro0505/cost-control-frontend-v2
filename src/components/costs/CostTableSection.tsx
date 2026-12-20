"use client";

import { Fragment, useState } from "react";
import { useCosts } from "@/hooks/use-costs";
import { MoneySummary } from "@/types/money-summary";
import { Cost, UpdateCostInput, calculationTypeLabels } from "@/types/cost";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shadcn/ui/table";
import { Button } from "@/shadcn/ui/button";
import { Input } from "@/shadcn/ui/input";
import { Checkbox } from "@/shadcn/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shadcn/ui/select";
import { Pencil, Trash2, Check, CheckCircle2, Circle, X, Loader2, ArrowUp, ArrowDown, ArrowUpDown, CalendarPlus, Tag, Repeat } from "lucide-react";
import { FieldError } from "@/components/forms/FieldError";
import { getAmountError, getPercentageError, parseDecimal } from "@/utils/form-utils";
import { CostDescriptionCombobox } from "@/components/forms/CostDescriptionCombobox";
import { refreshCostDescriptions } from "@/hooks/use-cost-descriptions";
import { refreshCostCategories } from "@/hooks/use-cost-categories";
import { CostCategoryCombobox } from "@/components/forms/CostCategoryCombobox";
import { CostCategorySelection } from "@/types/cost-category";
import { categorySelectionOf, EMPTY_COST_CATEGORY, toCostCategoryPayload } from "@/utils/cost-category-utils";
import { invalidateData } from "@/lib/data-invalidation";
import { CostDescriptionSelection } from "@/types/cost-description";
import { toCostDescriptionPayload } from "@/utils/cost-description-utils";
import { ConfirmDialog } from "@/components/forms/ConfirmDialog";
import { ExportCostModal } from "@/components/costs/ExportCostModal";
import { CostSharesSection } from "@/components/costs/CostSharesSection";
import { CostSharesIndicator } from "@/components/costs/CostSharesIndicator";
import { useCostSharesForm } from "@/hooks/use-cost-shares-form";
import { refreshCostSharePeople } from "@/hooks/use-cost-share-people";
import { resolveCostAmounts, toSharesPayload, validateShares } from "@/utils/cost-share-utils";
import { formatBRL, fromCents } from "@/utils/currency-utils";
import { formatDateString, shortMonthYearLabel } from "@/utils/date-utils";

type Props = {
    year: number;
    month: number;
    onSummaryUpdate: (summary: MoneySummary) => void;
};

type EditForm = Omit<UpdateCostInput, "description" | "costDescriptionId" | "amount" | "percentage" | "paymentDate"> & {
    amount: string;
    percentage: string;
    paymentDate: string;
};

type SortKey = "description" | "category" | "calculationType" | "amount" | "percentage" | "paymentDate" | "recurrent";
type SortState = { key: SortKey; direction: "asc" | "desc" } | null;

const sortValue = (cost: Cost, key: SortKey): string | number => {
    switch (key) {
        case "description": return cost.description;
        case "category": return cost.costCategoryName ?? "\uffff";
        case "calculationType": return calculationTypeLabels[cost.calculationType];
        case "amount": return cost.amount ?? 0;
        case "percentage": return cost.percentage ?? 0;
        case "paymentDate": return cost.paymentDate ?? "";
        case "recurrent": return cost.recurrent ? "Sim" : "Não";
    }
};

const compareCosts = (a: Cost, b: Cost, sort: NonNullable<SortState>) => {
    const left = sortValue(a, sort.key);
    const right = sortValue(b, sort.key);
    const result = typeof left === "number" && typeof right === "number"
        ? left - right
        : String(left).localeCompare(String(right), "pt-BR", { sensitivity: "base" });
    return sort.direction === "asc" ? result : -result;
};

type ToggleField = "paid" | "recurrent";

const toggleStyles: Record<ToggleField, { on: string; off: string; OnIcon: typeof Circle; OffIcon: typeof Circle; label: (on: boolean) => string }> = {
    paid: {
        on: "border-green-200 bg-green-50 text-green-700 hover:bg-green-100 dark:border-green-500/30 dark:bg-green-500/15 dark:text-green-300 dark:hover:bg-green-500/25",
        off: "border-dashed text-muted-foreground hover:border-green-300 hover:text-green-700 dark:hover:border-green-500/40 dark:hover:text-green-300",
        OnIcon: CheckCircle2,
        OffIcon: Circle,
        label: (on) => (on ? "Marcar como não pago" : "Marcar como pago"),
    },
    recurrent: {
        on: "border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25",
        off: "border-dashed text-muted-foreground hover:border-sky-300 hover:text-sky-700 dark:hover:border-sky-500/40 dark:hover:text-sky-300",
        OnIcon: Repeat,
        OffIcon: Repeat,
        label: (on) => (on ? "Marcar como não recorrente" : "Marcar como recorrente"),
    },
};

function StatusToggle({ field, checked, pending, onToggle }: { field: ToggleField; checked: boolean; pending: boolean; onToggle: () => void }) {
    const style = toggleStyles[field];
    const Icon = pending ? Loader2 : checked ? style.OnIcon : style.OffIcon;
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={style.label(checked)}
            title={style.label(checked)}
            disabled={pending}
            onClick={onToggle}
            className={`inline-flex min-w-[68px] items-center justify-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait disabled:opacity-70 ${checked ? style.on : style.off}`}
        >
            <Icon className={`h-3.5 w-3.5 ${pending ? "animate-spin" : ""} ${!checked && field === "recurrent" ? "opacity-50" : ""}`} />
            {checked ? "Sim" : "Não"}
        </button>
    );
}

function PaymentDateBadge({ cost }: { cost: Cost }) {
    if (!cost.paymentDate) return <span className="text-xs text-muted-foreground">No mês</span>;
    const paymentYear = Number(cost.paymentDate.slice(0, 4));
    const paymentMonth = Number(cost.paymentDate.slice(5, 7));
    const otherMonth = paymentYear !== cost.referenceYear || paymentMonth !== cost.referenceMonth;
    return (
        <span className="inline-flex flex-col">
            <span className="tabular-nums">{formatDateString(cost.paymentDate)}</span>
            {otherMonth && (
                <span className="text-xs text-amber-600 dark:text-amber-400">
                    paga em {shortMonthYearLabel(paymentYear, paymentMonth)}
                </span>
            )}
        </span>
    );
}

const sanitizeDecimal = (value: string) => value.replace(/[^0-9.,]/g, "");
const toNumber = (value: string) => parseDecimal(value) ?? 0;

export function CostTableSection({ year, month, onSummaryUpdate }: Props) {
    const { costs, loading, remove, edit, toggle } = useCosts(year, month);
    const [toggling, setToggling] = useState<Set<string>>(() => new Set());
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editForm, setEditForm] = useState<EditForm | null>(null);
    const [editDescription, setEditDescription] = useState<CostDescriptionSelection>({ id: null, name: "" });
    const [editCategory, setEditCategory] = useState<CostCategorySelection>(EMPTY_COST_CATEGORY);
    const [deleting, setDeleting] = useState<Cost | null>(null);
    const [exporting, setExporting] = useState<Cost | null>(null);
    const [saving, setSaving] = useState(false);
    const shares = useCostSharesForm();
    const [sort, setSort] = useState<SortState>(null);
    const sortGroup = (group: Cost[]) => (sort ? [...group].sort((a, b) => compareCosts(a, b, sort)) : group);
    const sortedCosts = [...sortGroup(costs.filter(cost => !cost.paid)), ...sortGroup(costs.filter(cost => cost.paid))];

    const toggleSort = (key: SortKey) => {
        setSort(prev => (prev?.key === key && prev.direction === "desc" ? { key, direction: "asc" } : { key, direction: "desc" }));
    };

    const sortableHead = (key: SortKey, label: string, align: "left" | "center" = "left") => {
        const active = sort?.key === key;
        const Icon = !active ? ArrowUpDown : sort.direction === "asc" ? ArrowUp : ArrowDown;
        return (
            <TableHead
                className={align === "center" ? "text-center" : undefined}
                aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : "none"}
            >
                <button
                    type="button"
                    onClick={() => toggleSort(key)}
                    className={`inline-flex items-center gap-1 hover:text-foreground ${active ? "text-foreground" : ""}`}
                >
                    {label}
                    <Icon className={`w-3.5 h-3.5 ${active ? "" : "opacity-40"}`} />
                </button>
            </TableHead>
        );
    };

    const startEdit = (cost: Cost) => {
        setEditingId(cost.id);
        setEditDescription({ id: cost.costDescriptionId ?? null, name: cost.description });
        setEditCategory(categorySelectionOf(cost.costCategoryId, cost.costCategoryName));
        setEditForm({
            calculationType: cost.calculationType,
            amount: String(cost.amount ?? ""),
            percentage: String(cost.percentage ?? ""),
            recurrent: cost.recurrent,
            paid: cost.paid,
            paymentDate: cost.paymentDate ?? "",
        });
        shares.reset(cost.shares);
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditForm(null);
        shares.reset();
    };

    const editPercentageError = editForm?.calculationType === "PERCENTAGE"
        ? getPercentageError(editForm.percentage)
        : undefined;
    const editAmountError = editForm?.calculationType === "FIXED" ? getAmountError(editForm.amount) : undefined;
    const editAmountMissing = !!editForm && !(editForm.calculationType === "FIXED" ? editForm.amount : editForm.percentage).trim();
    const editIsFixed = editForm?.calculationType === "FIXED";
    const editOwnMode = editIsFixed && shares.mode === "OWN";
    const editAmounts = resolveCostAmounts(editForm?.amount ?? "", shares.rows, editOwnMode ? "OWN" : "TOTAL");
    const editSharesValidation = validateShares(shares.rows, editAmounts.totalCents);
    const saveDisabled = saving || !!editPercentageError || !!editAmountError || editAmountMissing || !editDescription.name.trim() || !editSharesValidation.valid;

    const handleSave = async (id: number) => {
        if (!editForm || saveDisabled) return;

        const payload: UpdateCostInput = {
            ...editForm,
            ...toCostDescriptionPayload(editDescription),
            ...toCostCategoryPayload(editCategory),
            amount: editOwnMode ? fromCents(editAmounts.totalCents ?? 0) : toNumber(editForm.amount || "0"),
            percentage: editForm.calculationType === "FIXED" ? 0 : toNumber(editForm.percentage || "0"),
            paymentDate: editForm.paymentDate || null,
            shares: toSharesPayload(shares.rows)
        };

        setSaving(true);
        try {
            await edit(id, payload, (newSummary) => {
                onSummaryUpdate(newSummary);
            });
        } catch {
            return;
        } finally {
            setSaving(false);
        }
        refreshCostDescriptions();
        refreshCostCategories();
        refreshCostSharePeople();
        invalidateData("costs");
        cancelEdit();
    };

    const handleToggle = async (cost: Cost, field: ToggleField) => {
        const key = `${cost.id}:${field}`;
        if (toggling.has(key)) return;
        setToggling(prev => new Set(prev).add(key));
        try {
            await toggle(cost, field, onSummaryUpdate);
            invalidateData("costs");
        } catch {
            return;
        } finally {
            setToggling(prev => {
                const next = new Set(prev);
                next.delete(key);
                return next;
            });
        }
    };

    if (loading && costs.length === 0) {
        return (
            <div className="flex justify-center py-10">
                <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
            </div>
        );
    }

    return (
        <section className="w-full bg-page pb-10">
            <div className="max-w-7xl mx-auto px-6">
                <h2 className="text-xl font-bold text-gray-700 dark:text-slate-200 mb-4">Tabela de Gastos</h2>
                <div className="bg-card rounded-xl shadow-sm border overflow-hidden">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                {sortableHead("description", "Descrição")}
                                {sortableHead("category", "Categoria")}
                                {sortableHead("calculationType", "Tipo")}
                                {sortableHead("amount", "Valor (R$)")}
                                {sortableHead("percentage", "Porcentagem")}
                                {sortableHead("paymentDate", "Pagamento")}
                                {sortableHead("recurrent", "Recorrente", "center")}
                                <TableHead className="text-center">Pago</TableHead>
                                <TableHead className="text-right">Ações</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {sortedCosts.map((cost) => {
                                const paidStyle = cost.paid ? "line-through decoration-2 text-muted-foreground" : undefined;
                                return (
                                <Fragment key={cost.id}>
                                <TableRow className={editingId === cost.id ? "border-b-0" : cost.paid ? "bg-muted/30" : undefined}>
                                    {editingId === cost.id && editForm ? (
                                        <>
                                            <TableCell>
                                                <CostDescriptionCombobox
                                                    aria-label="Descrição"
                                                    value={editDescription}
                                                    onChange={setEditDescription}
                                                />
                                            </TableCell>
                                            <TableCell className="min-w-[180px]">
                                                <CostCategoryCombobox
                                                    aria-label="Categoria"
                                                    value={editCategory}
                                                    onChange={setEditCategory}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <Select
                                                    value={editForm.calculationType}
                                                    onValueChange={(v: "FIXED" | "PERCENTAGE") =>
                                                        { setEditForm({ ...editForm, calculationType: v }); shares.setMode("TOTAL"); }
                                                    }
                                                >
                                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="FIXED">{calculationTypeLabels.FIXED}</SelectItem>
                                                        <SelectItem value="PERCENTAGE">{calculationTypeLabels.PERCENTAGE}</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </TableCell>
                                            <TableCell>
                                                <Input
                                                    type="text"
                                                    inputMode="decimal"
                                                    placeholder="0.00"
                                                    aria-label={editOwnMode ? "Sua parte" : "Valor total"}
                                                    value={editForm.amount}
                                                    onChange={e => setEditForm({ ...editForm, amount: sanitizeDecimal(e.target.value) })}
                                                />
                                                <FieldError message={editAmountError} />
                                                {editOwnMode && <p className="mt-1 text-xs text-muted-foreground">sua parte</p>}
                                            </TableCell>
                                            <TableCell>
                                                <Input
                                                    type="text"
                                                    inputMode="decimal"
                                                    disabled={editForm.calculationType === "FIXED"}
                                                    value={editForm.calculationType === "FIXED" ? "" : editForm.percentage}
                                                    onChange={e => setEditForm({ ...editForm, percentage: sanitizeDecimal(e.target.value) })}
                                                />
                                                <FieldError message={editPercentageError} />
                                            </TableCell>
                                            <TableCell>
                                                <Input
                                                    type="date"
                                                    aria-label="Data de pagamento"
                                                    value={editForm.paymentDate}
                                                    onChange={e => setEditForm({ ...editForm, paymentDate: e.target.value })}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex justify-center">
                                                    <Checkbox checked={editForm.recurrent} onCheckedChange={v => setEditForm({ ...editForm, recurrent: !!v })} />
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex justify-center">
                                                    <Checkbox checked={editForm.paid} onCheckedChange={v => setEditForm({ ...editForm, paid: !!v })} />
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right space-x-2">
                                                <Button size="icon" variant="ghost" aria-label="Salvar" onClick={() => handleSave(cost.id)} disabled={saveDisabled}>
                                                    {saving
                                                        ? <Loader2 className="w-4 h-4 animate-spin" />
                                                        : <Check className="w-4 h-4 text-green-600 dark:text-green-400" />}
                                                </Button>
                                                <Button size="icon" variant="ghost" aria-label="Cancelar" onClick={cancelEdit} disabled={saving}>
                                                    <X className="w-4 h-4 text-red-600 dark:text-red-400" />
                                                </Button>
                                            </TableCell>
                                        </>
                                    ) : (
                                        <>
                                            <TableCell className={`font-medium ${paidStyle ?? ""}`}>{cost.description}</TableCell>
                                            <TableCell>
                                                {cost.costCategoryName ? (
                                                    <span className="inline-flex max-w-[180px] items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                                                        <Tag className="h-3 w-3 shrink-0" />
                                                        <span className="truncate">{cost.costCategoryName}</span>
                                                    </span>
                                                ) : <span className="text-xs text-muted-foreground">—</span>}
                                            </TableCell>
                                            <TableCell className={paidStyle}>{calculationTypeLabels[cost.calculationType]}</TableCell>
                                            <TableCell className={paidStyle}>
                                                {cost.sharedAmount > 0 ? (
                                                    <div className="flex flex-col gap-1">
                                                        <span>
                                                            {formatBRL(cost.amount)}
                                                            <span className="text-muted-foreground"> · sua parte {formatBRL(cost.ownAmount)}</span>
                                                        </span>
                                                        <CostSharesIndicator cost={cost} />
                                                        {cost.ownAmount < 0 && (
                                                            <span className="text-xs text-red-600 dark:text-red-400">
                                                                As partes passam do valor. Edite a divisão.
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : formatBRL(cost.amount)}
                                            </TableCell>
                                            <TableCell className={paidStyle}>
                                                {/* CORREÇÃO: Fallback visual para evitar que a célula suma se o valor for nulo */}
                                                {cost.calculationType === "PERCENTAGE" ? `${cost.percentage ?? 0}%` : "—"}
                                            </TableCell>
                                            <TableCell className={paidStyle}>
                                                <PaymentDateBadge cost={cost} />
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <StatusToggle
                                                    field="recurrent"
                                                    checked={cost.recurrent}
                                                    pending={toggling.has(`${cost.id}:recurrent`)}
                                                    onToggle={() => handleToggle(cost, "recurrent")}
                                                />
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <StatusToggle
                                                    field="paid"
                                                    checked={cost.paid}
                                                    pending={toggling.has(`${cost.id}:paid`)}
                                                    onToggle={() => handleToggle(cost, "paid")}
                                                />
                                            </TableCell>
                                            <TableCell className="text-right space-x-2">
                                                <Button size="icon" variant="ghost" aria-label="Exportar para outros meses" title="Exportar para outros meses" onClick={() => setExporting(cost)}>
                                                    <CalendarPlus className="w-4 h-4" />
                                                </Button>
                                                <Button size="icon" variant="ghost" onClick={() => startEdit(cost)}>
                                                    <Pencil className="w-4 h-4" />
                                                </Button>
                                                <Button size="icon" variant="ghost" onClick={() => setDeleting(cost)}>
                                                    <Trash2 className="w-4 h-4 text-red-500 dark:text-red-400" />
                                                </Button>
                                            </TableCell>
                                        </>
                                    )}
                                </TableRow>
                                {editingId === cost.id && editForm && (
                                    <TableRow className="hover:bg-transparent">
                                        <TableCell colSpan={9} className="pt-0">
                                            <CostSharesSection
                                                form={shares}
                                                amounts={editAmounts}
                                                validation={editSharesValidation}
                                                amountInput={editForm.amount}
                                                onAmountInputChange={(amount) => setEditForm(prev => (prev ? { ...prev, amount } : prev))}
                                                allowOwnMode={editIsFixed}
                                                disabled={saving}
                                            />
                                        </TableCell>
                                    </TableRow>
                                )}
                                </Fragment>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>
            </div>

            <ExportCostModal cost={exporting} onClose={() => setExporting(null)} />

            <ConfirmDialog
                open={deleting !== null}
                title="Excluir gasto?"
                description="Essa ação não pode ser desfeita."
                confirmLabel="Excluir"
                onCancel={() => setDeleting(null)}
                onConfirm={() => remove(deleting!.id, onSummaryUpdate).then(refreshCostDescriptions)}
            >
                {deleting && (
                    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg bg-slate-50 dark:bg-muted/40 p-4 text-sm">
                        <dt className="text-muted-foreground">Descrição</dt>
                        <dd className="font-medium">{deleting.description}</dd>
                        <dt className="text-muted-foreground">Valor</dt>
                        <dd className="font-medium">{formatBRL(deleting.amount)}</dd>
                        {deleting.sharedAmount > 0 && (
                            <>
                                <dt className="text-muted-foreground">Sua parte</dt>
                                <dd className="font-medium">{formatBRL(deleting.ownAmount)}</dd>
                                <dt className="text-muted-foreground">Divisão</dt>
                                <dd className="font-medium">{deleting.shares.map(share => share.personName).join(", ")}</dd>
                            </>
                        )}
                    </dl>
                )}
            </ConfirmDialog>
        </section>
    );
}
