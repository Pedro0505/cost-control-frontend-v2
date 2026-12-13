"use client";

import { FormEvent, useCallback, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { Table, TableBody, TableCell, TableRow } from "@/shadcn/ui/table";
import { Pagination } from "@/components/management/Pagination";
import { IncomeFormFields } from "@/components/management/IncomeFormFields";
import { IncomeEditDialog } from "@/components/management/IncomeEditDialog";
import { ConfirmDialog } from "@/components/forms/ConfirmDialog";
import { useIncomes } from "@/hooks/use-incomes";
import { useCreateIncome } from "@/hooks/use-create-income";
import { useDeleteIncome } from "@/hooks/use-delete-income";
import { Income } from "@/types/income";
import {
    buildCreateIncomeInput,
    emptyIncomeForm,
    INCOME_FORM_FIELDS,
    IncomeFormErrors,
    IncomeFormValues,
    validateIncomeForm
} from "@/utils/income-form";
import { handleFormApiError } from "@/utils/error-handler";
import { formatDateString } from "@/utils/date-utils";

const formatMoney = (value: number) => value.toLocaleString("pt-BR", { minimumFractionDigits: 2 });

export function IncomePanel() {
    const { data, page, setPage } = useIncomes(0, 5);
    const { execute: createIncome, loading: creating } = useCreateIncome();
    const { execute: deleteIncome } = useDeleteIncome();

    const [values, setValues] = useState<IncomeFormValues>(() => emptyIncomeForm());
    const [errors, setErrors] = useState<IncomeFormErrors>({});
    const [formKey, setFormKey] = useState(0);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState<Income | null>(null);

    const patchValues = useCallback((patch: Partial<IncomeFormValues>) => {
        setValues(prev => ({ ...prev, ...patch }));
        setErrors(prev => {
            const next = { ...prev };
            Object.keys(patch).forEach(key => delete next[key as keyof IncomeFormValues]);
            return next;
        });
    }, []);

    const closeEdit = useCallback(() => setEditingId(null), []);

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();

        const validation = validateIncomeForm(values);
        setErrors(validation);
        if (Object.keys(validation).length > 0) return;

        try {
            await createIncome(buildCreateIncomeInput(values));
            setValues(emptyIncomeForm(values.contractType));
            setErrors({});
            setFormKey(prev => prev + 1);
        } catch (error) {
            handleFormApiError(error, INCOME_FORM_FIELDS, setErrors);
        }
    };

    return (
        <div className="p-8 bg-card rounded-xl shadow-sm border flex flex-col min-h-[720px]">
            <div className="flex-1 flex flex-col">
                <h3 className="text-lg font-bold text-gray-700 dark:text-slate-200 mb-6 text-center">Cadastrar Nova Renda</h3>

                <form onSubmit={handleSubmit} className="space-y-4 mb-8" noValidate>
                    <IncomeFormFields
                        key={formKey}
                        idPrefix="new-income"
                        values={values}
                        errors={errors}
                        onChange={patchValues}
                        autoDescription
                    />
                    <div className="flex justify-center pt-2">
                        <Button type="submit" className="w-full max-w-[200px]" disabled={creating}>
                            {creating ? "Enviando..." : "Cadastrar Renda"}
                        </Button>
                    </div>
                </form>

                <div className="pt-6 border-t border-gray-100 dark:border-border flex-1 flex flex-col">
                    <h4 className="text-sm font-bold text-gray-500 dark:text-slate-400 mb-4 uppercase">Rendas Cadastradas</h4>
                    <div className="flex-1">
                        <Table>
                            <TableBody>
                                {data?.content.map((income) => (
                                    <TableRow key={income.id} className="group border-none hover:bg-gray-50/50 dark:hover:bg-muted/40">
                                        <TableCell className="py-2 pl-0">
                                            <div className="flex flex-col">
                                                <span className="font-medium text-gray-700 dark:text-slate-200 flex items-center gap-2">
                                                    {income.description}
                                                    <span className="text-[9px] bg-gray-100 dark:bg-muted px-1 rounded text-gray-500 dark:text-slate-400 font-bold">{income.contractType}</span>
                                                </span>

                                                <div className="flex items-center gap-2 text-[10px] text-gray-400">
                                                    <span>{formatDateString(income.referenceDate)}</span>

                                                    {income.contractType === "PJ" && income.businessDays != null && (
                                                        <>
                                                            <span>•</span>
                                                            <span className="bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 px-1.5 py-0.5 rounded-full font-medium">
                                                                {income.businessDays} {income.businessDays === 1 ? "dia útil" : "dias úteis"}
                                                            </span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="py-2 text-right font-bold text-green-600 dark:text-green-400 whitespace-nowrap">
                                            R$ {formatMoney(income.amount)}
                                        </TableCell>
                                        <TableCell className="py-2 pr-0 text-right w-20 whitespace-nowrap">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 text-gray-300 dark:text-slate-500 hover:text-primary transition-colors"
                                                title="Editar renda"
                                                aria-label="Editar renda"
                                                onClick={() => setEditingId(income.id)}
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 text-gray-300 dark:text-slate-500 hover:text-red-500 transition-colors"
                                                title="Excluir renda"
                                                aria-label="Excluir renda"
                                                onClick={() => setDeleting(income)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                    <div className="mt-4">
                        {data && <Pagination currentPage={page} totalPages={data.totalPages} onPageChange={setPage} />}
                    </div>
                </div>
            </div>

            <IncomeEditDialog incomeId={editingId} onClose={closeEdit} />

            <ConfirmDialog
                open={deleting !== null}
                title="Excluir renda?"
                description="Os custos percentuais do mês serão recalculados. Se esta for a única renda do mês, os gastos continuam lá, mas não dá para lançar novos até cadastrar outra."
                confirmLabel="Excluir"
                onCancel={() => setDeleting(null)}
                onConfirm={() => deleteIncome(deleting!.id)}
            >
                {deleting && (
                    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg bg-slate-50 dark:bg-muted/40 p-4 text-sm">
                        <dt className="text-muted-foreground">Descrição</dt>
                        <dd className="font-medium">{deleting.description} ({deleting.contractType})</dd>
                        <dt className="text-muted-foreground">Data</dt>
                        <dd className="font-medium">{formatDateString(deleting.referenceDate)}</dd>
                        <dt className="text-muted-foreground">Valor</dt>
                        <dd className="font-medium">R$ {formatMoney(deleting.amount)}</dd>
                    </dl>
                )}
            </ConfirmDialog>
        </div>
    );
}
