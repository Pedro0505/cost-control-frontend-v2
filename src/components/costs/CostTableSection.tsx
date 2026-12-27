"use client";

import { Fragment, useState } from "react";
import { useCosts } from "@/hooks/use-costs";
import { SortKey, SortState, sortCosts } from "@/utils/cost-sort";
import { EMPTY_COST_FILTERS, filterCosts, isInstallment } from "@/utils/cost-filter";
import { CostFiltersBar } from "@/components/costs/CostFiltersBar";
import { InstallmentBadge } from "@/components/costs/InstallmentBadge";
import { StatusToggle, ToggleField } from "@/components/costs/StatusToggle";
import { PaymentDateBadge } from "@/components/costs/PaymentDateBadge";
import { CostRowActions } from "@/components/costs/CostRowActions";
import { MoneySummary } from "@/types/money-summary";
import { Cost, UpdateCostInput, calculationTypeLabels } from "@/types/cost";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shadcn/ui/table";
import { Button } from "@/shadcn/ui/button";
import { Input } from "@/shadcn/ui/input";
import { Checkbox } from "@/shadcn/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shadcn/ui/select";
import { Check, X, Loader2, ArrowUp, ArrowDown, ArrowUpDown, Tag } from "lucide-react";
import { FieldError } from "@/components/forms/FieldError";
import { getAmountError, getPercentageError, parseDecimal, todayIsoDate } from "@/utils/form-utils";
import { CostDescriptionCombobox } from "@/components/forms/CostDescriptionCombobox";
import { refreshCostDescriptions } from "@/hooks/use-cost-descriptions";
import { refreshCostCategories, useCostCategories } from "@/hooks/use-cost-categories";
import { CostCategoryCombobox } from "@/components/forms/CostCategoryCombobox";
import { CostCategorySelection } from "@/types/cost-category";
import { categorySelectionOf, EMPTY_COST_CATEGORY, toCostCategoryPayload } from "@/utils/cost-category-utils";
import { invalidateData } from "@/lib/data-invalidation";
import { CostDescriptionSelection } from "@/types/cost-description";
import { toCostDescriptionPayload } from "@/utils/cost-description-utils";
import { ExportCostModal } from "@/components/costs/ExportCostModal";
import { CostSharesSection } from "@/components/costs/CostSharesSection";
import { AnticipatedHint } from "@/components/costs/AnticipatedHint";
import { CostSharesIndicator } from "@/components/costs/CostSharesIndicator";
import { useCostSharesForm } from "@/hooks/use-cost-shares-form";
import { refreshCostSharePeople } from "@/hooks/use-cost-share-people";
import { resolveCostAmounts, toSharesPayload, validateShares } from "@/utils/cost-share-utils";
import { formatBRL, fromCents } from "@/utils/currency-utils";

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

const sanitizeDecimal = (value: string) => value.replace(/[^0-9.,]/g, "");
const toNumber = (value: string) => parseDecimal(value) ?? 0;

export function CostTableSection({ year, month, onSummaryUpdate }: Props) {
    const { costs, loading, removeWithUndo, edit, toggle } = useCosts(year, month);
    const [toggling, setToggling] = useState<Set<string>>(() => new Set());
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editForm, setEditForm] = useState<EditForm | null>(null);
    const [editDescription, setEditDescription] = useState<CostDescriptionSelection>({ id: null, name: "" });
    const [editCategory, setEditCategory] = useState<CostCategorySelection>(EMPTY_COST_CATEGORY);
    const [exporting, setExporting] = useState<Cost | null>(null);
    const [saving, setSaving] = useState(false);
    const shares = useCostSharesForm();
    const [sort, setSort] = useState<SortState>(null);
    const [filters, setFilters] = useState(EMPTY_COST_FILTERS);
    const { items: categories } = useCostCategories();
    const filteredCosts = filterCosts(costs, filters, todayIsoDate());
    const editingHidden = costs.find(cost => cost.id === editingId && !filteredCosts.includes(cost));
    const sortedCosts = sortCosts(editingHidden ? [...filteredCosts, editingHidden] : filteredCosts, sort);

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
                {costs.length > 0 && (
                    <CostFiltersBar
                        filters={filters}
                        onChange={setFilters}
                        categories={categories}
                        shown={filteredCosts.length}
                        total={costs.length}
                        shownAmount={filteredCosts.reduce((sum, cost) => sum + (cost.amount ?? 0), 0)}
                    />
                )}
                <div className="bg-card rounded-xl shadow-sm border overflow-hidden">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                {sortableHead("description", "Descrição")}
                                {sortableHead("category", "Categoria")}
                                {sortableHead("amount", "Valor")}
                                {sortableHead("paymentDate", "Pagamento")}
                                {sortableHead("recurrent", "Recorrente", "center")}
                                <TableHead className="text-center">Pago</TableHead>
                                <TableHead className="w-[88px] text-right"><span className="sr-only">Ações</span></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {costs.length > 0 && sortedCosts.length === 0 && (
                                <TableRow className="hover:bg-transparent">
                                    <TableCell colSpan={7} className="py-10 text-center text-muted-foreground">
                                        <p>Nenhum gasto com esses filtros neste mês.</p>
                                        <Button variant="link" size="sm" onClick={() => setFilters(EMPTY_COST_FILTERS)}>Limpar filtros</Button>
                                    </TableCell>
                                </TableRow>
                            )}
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
                                            <TableCell className="min-w-[200px]">
                                                <div className="flex gap-2">
                                                    <Select
                                                        value={editForm.calculationType}
                                                        onValueChange={(v: "FIXED" | "PERCENTAGE") =>
                                                            { setEditForm({ ...editForm, calculationType: v }); shares.setMode("TOTAL"); }
                                                        }
                                                    >
                                                        <SelectTrigger aria-label="Tipo" className="w-[120px] shrink-0"><SelectValue /></SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="FIXED">{calculationTypeLabels.FIXED}</SelectItem>
                                                            <SelectItem value="PERCENTAGE">{calculationTypeLabels.PERCENTAGE}</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                    {editIsFixed ? (
                                                        <Input
                                                            type="text"
                                                            inputMode="decimal"
                                                            placeholder="0.00"
                                                            aria-label={editOwnMode ? "Sua parte" : "Valor total"}
                                                            value={editForm.amount}
                                                            onChange={e => setEditForm({ ...editForm, amount: sanitizeDecimal(e.target.value) })}
                                                        />
                                                    ) : (
                                                        <Input
                                                            type="text"
                                                            inputMode="decimal"
                                                            placeholder="%"
                                                            aria-label="Porcentagem"
                                                            value={editForm.percentage}
                                                            onChange={e => setEditForm({ ...editForm, percentage: sanitizeDecimal(e.target.value) })}
                                                        />
                                                    )}
                                                </div>
                                                <FieldError message={editIsFixed ? editAmountError : editPercentageError} />
                                                {editOwnMode && <p className="mt-1 text-xs text-muted-foreground">sua parte</p>}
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
                                                    <Checkbox checked={editForm.recurrent} disabled={isInstallment(cost)} onCheckedChange={v => setEditForm({ ...editForm, recurrent: !!v })} />
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex justify-center">
                                                    <Checkbox checked={editForm.paid} onCheckedChange={v => setEditForm({ ...editForm, paid: !!v })} />
                                                </div>
                                            </TableCell>
                                            <TableCell className="whitespace-nowrap text-right">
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
                                            <TableCell className="font-medium">
                                                <span className="inline-flex items-center gap-2">
                                                    <span className={paidStyle}>{cost.description}</span>
                                                    <InstallmentBadge cost={cost} />
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                {cost.costCategoryName ? (
                                                    <span className="inline-flex max-w-[180px] items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                                                        <Tag className="h-3 w-3 shrink-0" />
                                                        <span className="truncate">{cost.costCategoryName}</span>
                                                    </span>
                                                ) : <span className="text-xs text-muted-foreground">—</span>}
                                            </TableCell>
                                            <TableCell className={`whitespace-nowrap tabular-nums ${paidStyle ?? ""}`}>
                                                {cost.sharedAmount > 0 ? (
                                                    <div className="flex flex-col gap-1">
                                                        <span>
                                                            {formatBRL(cost.amount)}
                                                            <span className="text-muted-foreground"> · sua parte {formatBRL(cost.ownAmount)}</span>
                                                        </span>
                                                        <CostSharesIndicator cost={cost} />
                                                        <AnticipatedHint cost={cost} />
                                                        {cost.ownAmount < 0 && (
                                                            <span className="text-xs text-red-600 dark:text-red-400">
                                                                As partes passam do valor. Edite a divisão.
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : <span className="font-medium">{formatBRL(cost.amount)}</span>}
                                                {cost.calculationType === "PERCENTAGE" && (
                                                    <span className="mt-0.5 block text-xs text-muted-foreground">
                                                        {calculationTypeLabels.PERCENTAGE} · {cost.percentage ?? 0}%
                                                    </span>
                                                )}
                                            </TableCell>
                                            <TableCell className={`whitespace-nowrap ${paidStyle ?? ""}`}>
                                                <PaymentDateBadge cost={cost} />
                                            </TableCell>
                                            <TableCell className="text-center">
                                                {isInstallment(cost) ? (
                                                    <span className="text-xs text-muted-foreground">Parcelado</span>
                                                ) : (
                                                    <StatusToggle
                                                        field="recurrent"
                                                        checked={cost.recurrent}
                                                        pending={toggling.has(`${cost.id}:recurrent`)}
                                                        onToggle={() => handleToggle(cost, "recurrent")}
                                                    />
                                                )}
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <StatusToggle
                                                    field="paid"
                                                    checked={cost.paid}
                                                    pending={toggling.has(`${cost.id}:paid`)}
                                                    onToggle={() => handleToggle(cost, "paid")}
                                                />
                                            </TableCell>
                                            <TableCell className="whitespace-nowrap text-right">
                                                <CostRowActions
                                                    onEdit={() => startEdit(cost)}
                                                    onExport={() => setExporting(cost)}
                                                    onDelete={() => removeWithUndo(cost, onSummaryUpdate, refreshCostDescriptions)}
                                                    onDeleteFollowing={isInstallment(cost) && cost.installmentNumber !== cost.installmentCount
                                                        ? () => removeWithUndo(cost, onSummaryUpdate, refreshCostDescriptions, true)
                                                        : undefined}
                                                />
                                            </TableCell>
                                        </>
                                    )}
                                </TableRow>
                                {editingId === cost.id && editForm && (
                                    <TableRow className="hover:bg-transparent">
                                        <TableCell colSpan={7} className="pt-0">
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

        </section>
    );
}
