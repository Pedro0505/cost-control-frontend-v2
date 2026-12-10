"use client";

import { FormEvent, useCallback, useState } from "react";
import { FileText, Info, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { Table, TableBody, TableCell, TableRow } from "@/shadcn/ui/table";
import { Pagination } from "@/components/management/Pagination";
import { ContractFormFields } from "@/components/management/ContractFormFields";
import { ContractEditDialog } from "@/components/management/ContractEditDialog";
import { DeletedContractDataDialog } from "@/components/management/DeletedContractDataDialog";
import { ConfirmDialog } from "@/components/forms/ConfirmDialog";
import { useContracts } from "@/hooks/use-contracts";
import { useSaveContract } from "@/hooks/use-save-contract";
import { useDeleteContract } from "@/hooks/use-delete-contract";
import { ContractKind, ContractResponseDTO } from "@/types/contract";
import {
    buildContractRequest,
    CONTRACT_FIELD_ALIASES,
    CONTRACT_FORM_FIELDS,
    ContractFormErrors,
    ContractFormValues,
    emptyContractForm,
    validateContractForm
} from "@/utils/contract-form";
import { handleFormApiError } from "@/utils/error-handler";
import { formatDateString } from "@/utils/date-utils";
import { isIsoDate, lastDayOfPreviousMonth } from "@/utils/form-utils";

const formatMoney = (value: number | null) => value?.toLocaleString("pt-BR", { minimumFractionDigits: 2 }) ?? "-";

export function ContractPanel() {
    const { data, page, setPage } = useContracts(0, 5);
    const { save, saving, conflictDialog } = useSaveContract();
    const { execute: deleteContract } = useDeleteContract();

    const [kind, setKind] = useState<ContractKind>("PJ");
    const [values, setValues] = useState<ContractFormValues>(emptyContractForm);
    const [errors, setErrors] = useState<ContractFormErrors>({});
    const [editingId, setEditingId] = useState<number | null>(null);
    const [deleting, setDeleting] = useState<ContractResponseDTO | null>(null);

    const patchValues = useCallback((patch: Partial<ContractFormValues>) => {
        setValues(prev => ({ ...prev, ...patch }));
        setErrors(prev => {
            const next = { ...prev };
            Object.keys(patch).forEach(key => delete next[key as keyof ContractFormValues]);
            return next;
        });
    }, []);

    const handleKindChange = (next: ContractKind) => {
        setKind(next);
        setErrors({});
    };

    const closeEdit = useCallback(() => setEditingId(null), []);

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();

        const validation = validateContractForm(kind, values);
        setErrors(validation);
        if (Object.keys(validation).length > 0) return;

        try {
            const saved = await save(buildContractRequest(kind, values));
            if (saved) {
                setValues(emptyContractForm());
                setErrors({});
            }
        } catch (error) {
            handleFormApiError(error, CONTRACT_FORM_FIELDS, setErrors, CONTRACT_FIELD_ALIASES);
        }
    };

    const busy = saving || conflictDialog.conflict !== null;
    const closingDate = isIsoDate(values.contractInitDate) ? formatDateString(lastDayOfPreviousMonth(values.contractInitDate)) : null;

    return (
        <div className="p-8 bg-card rounded-xl shadow-sm border flex flex-col min-h-[720px]">
            <div className="flex-1 flex flex-col">
                <h3 className="text-lg font-bold text-gray-700 dark:text-slate-200 mb-6 text-center">Cadastrar Contrato</h3>

                <form onSubmit={handleSubmit} className="space-y-4 mb-8" noValidate>
                    <ContractFormFields
                        idPrefix="new-contract"
                        kind={kind}
                        onKindChange={handleKindChange}
                        values={values}
                        errors={errors}
                        onChange={patchValues}
                    />

                    <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                        <Info className="w-3.5 h-3.5 mt-px shrink-0" />
                        <span>
                            Se houver um contrato em aberto, ele será encerrado automaticamente
                            {closingDate ? ` em ${closingDate}` : ""} (último dia do mês anterior ao início do novo).
                        </span>
                    </p>

                    <div className="flex justify-center pt-2">
                        <Button type="submit" className="w-full max-w-[200px]" disabled={busy}>
                            {busy ? "Enviando..." : "Cadastrar Contrato"}
                        </Button>
                    </div>
                </form>

                <div className="pt-6 border-t border-gray-100 dark:border-border flex-1 flex flex-col">
                    <h4 className="text-sm font-bold text-gray-500 dark:text-slate-400 mb-4 uppercase">Contratos Cadastrados</h4>
                    <div className="flex-1">
                        <Table>
                            <TableBody>
                                {data?.content.map((contract) => (
                                    <TableRow key={contract.id} className="group border-none hover:bg-gray-50/50 dark:hover:bg-muted/40">
                                        <TableCell className="py-2 pl-0">
                                            <div className="flex items-center gap-2">
                                                <FileText className="w-4 h-4 text-blue-500" />
                                                <div className="flex flex-col">
                                                    <span className="font-medium text-gray-700 dark:text-slate-200">Contrato {contract.contractType}</span>
                                                    <span className="text-[10px] text-gray-400">
                                                        {formatDateString(contract.initDate)} - {contract.endDate ? formatDateString(contract.endDate) : "Atual"}
                                                    </span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell className="py-2 text-right font-bold text-gray-600 dark:text-slate-300 whitespace-nowrap">
                                            {contract.contractType === "PJ"
                                                ? `R$ ${formatMoney(contract.hourlyRate)}/h`
                                                : `R$ ${formatMoney(contract.netSalary)}`}
                                        </TableCell>
                                        <TableCell className="py-2 pr-0 text-right w-20 whitespace-nowrap">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 text-gray-300 dark:text-slate-500 hover:text-primary transition-colors"
                                                title="Editar contrato"
                                                aria-label="Editar contrato"
                                                onClick={() => setEditingId(contract.id)}
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-8 w-8 text-gray-300 dark:text-slate-500 hover:text-red-500 transition-colors"
                                                title="Excluir contrato"
                                                aria-label="Excluir contrato"
                                                onClick={() => setDeleting(contract)}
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

            <DeletedContractDataDialog {...conflictDialog} />

            <ContractEditDialog contractId={editingId} onClose={closeEdit} />

            <ConfirmDialog
                open={deleting !== null}
                title={`Excluir contrato ${deleting?.contractType ?? ""}?`}
                description="As rendas e os custos do período deste contrato deixam de aparecer (exclusão lógica). Se depois você criar um contrato que cubra o mesmo período, poderá reaproveitar esses dados."
                confirmLabel="Excluir"
                onCancel={() => setDeleting(null)}
                onConfirm={() => deleteContract(deleting!.id)}
            >
                {deleting && (
                    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg bg-slate-50 dark:bg-muted/40 p-4 text-sm">
                        <dt className="text-muted-foreground">Período</dt>
                        <dd className="font-medium">
                            {formatDateString(deleting.initDate)} - {deleting.endDate ? formatDateString(deleting.endDate) : "Atual"}
                        </dd>
                        <dt className="text-muted-foreground">Valor</dt>
                        <dd className="font-medium">
                            {deleting.contractType === "PJ" ? `R$ ${formatMoney(deleting.hourlyRate)}/h` : `R$ ${formatMoney(deleting.netSalary)}`}
                        </dd>
                    </dl>
                )}
            </ConfirmDialog>
        </div>
    );
}
