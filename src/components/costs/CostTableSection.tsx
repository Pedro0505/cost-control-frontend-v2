"use client";

import { useState } from "react";
import { useCosts } from "@/hooks/use-costs";
import { MoneySummary } from "@/types/money-summary";
import { Cost, UpdateCostInput } from "@/types/cost";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shadcn/ui/table";
import { Button } from "@/shadcn/ui/button";
import { Input } from "@/shadcn/ui/input";
import { Checkbox } from "@/shadcn/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shadcn/ui/select";
import { Pencil, Trash2, Check, X, Loader2 } from "lucide-react";
import { FieldError } from "@/components/forms/FieldError";
import { getPercentageError } from "@/utils/form-utils";
import { CostDescriptionCombobox } from "@/components/forms/CostDescriptionCombobox";
import { refreshCostDescriptions } from "@/hooks/use-cost-descriptions";
import { CostDescriptionSelection } from "@/types/cost-description";
import { toCostDescriptionPayload } from "@/utils/cost-description-utils";
import { ConfirmDialog } from "@/components/forms/ConfirmDialog";

type Props = {
    year: number;
    month: number;
    onSummaryUpdate: (summary: MoneySummary) => void;
};

type EditForm = Omit<UpdateCostInput, "description" | "costDescriptionId" | "amount" | "percentage"> & {
    amount: string;
    percentage: string;
};

const sanitizeDecimal = (value: string) => value.replace(/[^0-9.,]/g, "");
const toNumber = (value: string) => Number(value.replace(",", "."));

export function CostTableSection({ year, month, onSummaryUpdate }: Props) {
    const { costs, loading, remove, edit } = useCosts(year, month);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editForm, setEditForm] = useState<EditForm | null>(null);
    const [editDescription, setEditDescription] = useState<CostDescriptionSelection>({ id: null, name: "" });
    const [deleting, setDeleting] = useState<Cost | null>(null);

    const startEdit = (cost: Cost) => {
        setEditingId(cost.id);
        setEditDescription({ id: cost.costDescriptionId ?? null, name: cost.description });
        setEditForm({
            calculationType: cost.calculationType,
            amount: String(cost.amount ?? ""),
            percentage: String(cost.percentage ?? ""),
            recurrent: cost.recurrent,
            paid: cost.paid,
        });
    };

    const editPercentageError = editForm?.calculationType === "PERCENTAGE"
        ? getPercentageError(editForm.percentage)
        : undefined;
    const editAmountMissing = !!editForm && !(editForm.calculationType === "FIXED" ? editForm.amount : editForm.percentage).trim();

    const handleSave = async (id: number) => {
        if (!editForm || editPercentageError || editAmountMissing || !editDescription.name.trim()) return;

        const payload: UpdateCostInput = {
            ...editForm,
            ...toCostDescriptionPayload(editDescription),
            amount: toNumber(editForm.amount || "0"),
            percentage: editForm.calculationType === "FIXED" ? 0 : toNumber(editForm.percentage || "0")
        };

        await edit(id, payload, (newSummary) => {
            onSummaryUpdate(newSummary);
        });
        refreshCostDescriptions();
        setEditingId(null);
        setEditForm(null);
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
                                <TableHead>Descrição</TableHead>
                                <TableHead>Tipo</TableHead>
                                <TableHead>Valor (R$)</TableHead>
                                <TableHead>Porcentagem</TableHead>
                                <TableHead className="text-center">Recorrente</TableHead>
                                <TableHead className="text-center">Pago</TableHead>
                                <TableHead className="text-right">Ações</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {costs.map((cost) => (
                                <TableRow key={cost.id}>
                                    {editingId === cost.id && editForm ? (
                                        <>
                                            <TableCell>
                                                <CostDescriptionCombobox
                                                    aria-label="Descrição"
                                                    value={editDescription}
                                                    onChange={setEditDescription}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <Select
                                                    value={editForm.calculationType}
                                                    onValueChange={(v: "FIXED" | "PERCENTAGE") =>
                                                        setEditForm({ ...editForm, calculationType: v })
                                                    }
                                                >
                                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="FIXED">FIXED</SelectItem>
                                                        <SelectItem value="PERCENTAGE">PERCENTAGE</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </TableCell>
                                            <TableCell>
                                                <Input
                                                    type="text"
                                                    inputMode="decimal"
                                                    placeholder="0.00"
                                                    value={editForm.amount}
                                                    onChange={e => setEditForm({ ...editForm, amount: sanitizeDecimal(e.target.value) })}
                                                />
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
                                                <Button size="icon" variant="ghost" onClick={() => handleSave(cost.id)} disabled={!!editPercentageError || editAmountMissing || !editDescription.name.trim()}>
                                                    <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
                                                </Button>
                                                <Button size="icon" variant="ghost" onClick={() => { setEditingId(null); setEditForm(null); }}>
                                                    <X className="w-4 h-4 text-red-600 dark:text-red-400" />
                                                </Button>
                                            </TableCell>
                                        </>
                                    ) : (
                                        <>
                                            <TableCell className="font-medium">{cost.description}</TableCell>
                                            <TableCell>{cost.calculationType}</TableCell>
                                            <TableCell>R$ {cost.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</TableCell>
                                            <TableCell>
                                                {/* CORREÇÃO: Fallback visual para evitar que a célula suma se o valor for nulo */}
                                                {cost.calculationType === "PERCENTAGE" ? `${cost.percentage ?? 0}%` : "—"}
                                            </TableCell>
                                            <TableCell className="text-center">{cost.recurrent ? "Sim" : "Não"}</TableCell>
                                            <TableCell className="text-center">{cost.paid ? "Sim" : "Não"}</TableCell>
                                            <TableCell className="text-right space-x-2">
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
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </div>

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
                        <dd className="font-medium">R$ {deleting.amount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</dd>
                    </dl>
                )}
            </ConfirmDialog>
        </section>
    );
}
