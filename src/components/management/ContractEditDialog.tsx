"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shadcn/ui/dialog";
import { Button } from "@/shadcn/ui/button";
import { ContractFormFields } from "@/components/management/ContractFormFields";
import { DeletedContractDataDialog } from "@/components/management/DeletedContractDataDialog";
import { useSaveContract } from "@/hooks/use-save-contract";
import { contractService } from "@/services/contract";
import { ContractResponseDTO } from "@/types/contract";
import {
    buildContractRequest,
    CONTRACT_FIELD_ALIASES,
    CONTRACT_FORM_FIELDS,
    ContractFormErrors,
    ContractFormValues,
    contractToForm,
    emptyContractForm,
    validateContractForm
} from "@/utils/contract-form";
import { handleFormApiError } from "@/utils/error-handler";

interface Props {
    contractId: number | null;
    onClose: () => void;
}

export function ContractEditDialog({ contractId, onClose }: Props) {
    const [contract, setContract] = useState<ContractResponseDTO | null>(null);
    const [values, setValues] = useState<ContractFormValues>(emptyContractForm);
    const [errors, setErrors] = useState<ContractFormErrors>({});
    const [loading, setLoading] = useState(false);
    const { save, saving, conflictDialog } = useSaveContract();

    useEffect(() => {
        if (contractId == null) {
            setContract(null);
            return;
        }

        let ignore = false;
        setLoading(true);
        setErrors({});

        contractService.getById(contractId)
            .then(response => {
                if (ignore) return;
                setContract(response);
                setValues(contractToForm(response));
            })
            .catch(() => {
                if (!ignore) onClose();
            })
            .finally(() => {
                if (!ignore) setLoading(false);
            });

        return () => {
            ignore = true;
        };
    }, [contractId, onClose]);

    const patchValues = useCallback((patch: Partial<ContractFormValues>) => {
        setValues(prev => ({ ...prev, ...patch }));
        setErrors(prev => {
            const next = { ...prev };
            Object.keys(patch).forEach(key => delete next[key as keyof ContractFormValues]);
            return next;
        });
    }, []);

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        if (!contract) return;

        const validation = validateContractForm(contract.contractType, values);
        setErrors(validation);
        if (Object.keys(validation).length > 0) return;

        try {
            const saved = await save(buildContractRequest(contract.contractType, values, contract.id));
            if (saved) onClose();
        } catch (error) {
            handleFormApiError(error, CONTRACT_FORM_FIELDS, setErrors, CONTRACT_FIELD_ALIASES);
        }
    };

    const busy = saving || conflictDialog.conflict !== null;

    return (
        <>
            <Dialog open={contractId != null} onOpenChange={(open) => !open && !busy && onClose()}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Editar contrato {contract?.contractType ?? ""}</DialogTitle>
                        <DialogDescription>
                            Altere o valor ou o período do contrato.
                        </DialogDescription>
                    </DialogHeader>

                    {loading || !contract ? (
                        <div className="flex justify-center py-10">
                            <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                            <ContractFormFields
                                idPrefix="edit-contract"
                                kind={contract.contractType}
                                kindLocked
                                values={values}
                                errors={errors}
                                onChange={patchValues}
                            />

                            <div className="flex items-start gap-2 rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                                <AlertTriangle className="w-4 h-4 shrink-0" />
                                <span>
                                    Mudar o valor do contrato recalcula as rendas automáticas e os custos percentuais dos meses afetados.
                                </span>
                            </div>

                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancelar</Button>
                                <Button type="submit" disabled={busy}>
                                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                                    Salvar
                                </Button>
                            </DialogFooter>
                        </form>
                    )}
                </DialogContent>
            </Dialog>

            <DeletedContractDataDialog {...conflictDialog} />
        </>
    );
}
