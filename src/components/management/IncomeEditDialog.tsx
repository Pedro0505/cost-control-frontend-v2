"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Info, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shadcn/ui/dialog";
import { Button } from "@/shadcn/ui/button";
import { IncomeFormFields } from "@/components/management/IncomeFormFields";
import { useUpdateIncome } from "@/hooks/use-update-income";
import { getIncomeById } from "@/services/income";
import { Income } from "@/types/income";
import {
    buildUpdateIncomeInput,
    emptyIncomeForm,
    INCOME_FORM_FIELDS,
    IncomeFormErrors,
    IncomeFormValues,
    incomeToForm,
    validateIncomeForm
} from "@/utils/income-form";
import { handleFormApiError } from "@/utils/error-handler";
import { monthBounds } from "@/utils/form-utils";

interface Props {
    incomeId: number | null;
    onClose: () => void;
}

export function IncomeEditDialog({ incomeId, onClose }: Props) {
    const [income, setIncome] = useState<Income | null>(null);
    const [values, setValues] = useState<IncomeFormValues>(() => emptyIncomeForm());
    const [errors, setErrors] = useState<IncomeFormErrors>({});
    const [loading, setLoading] = useState(false);
    const { execute, loading: saving } = useUpdateIncome();

    useEffect(() => {
        if (incomeId == null) {
            setIncome(null);
            return;
        }

        let ignore = false;
        setLoading(true);
        setErrors({});

        getIncomeById(incomeId)
            .then(response => {
                if (ignore) return;
                setIncome(response);
                setValues(incomeToForm(response));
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
    }, [incomeId, onClose]);

    const patchValues = useCallback((patch: Partial<IncomeFormValues>) => {
        setValues(prev => ({ ...prev, ...patch }));
        setErrors(prev => {
            const next = { ...prev };
            Object.keys(patch).forEach(key => delete next[key as keyof IncomeFormValues]);
            return next;
        });
    }, []);

    const handleSubmit = async (event: FormEvent) => {
        event.preventDefault();
        if (!income) return;

        const validation = validateIncomeForm(values, income.referenceDate);
        setErrors(validation);
        if (Object.keys(validation).length > 0) return;

        try {
            await execute(income.id, buildUpdateIncomeInput(values));
            onClose();
        } catch (error) {
            handleFormApiError(error, INCOME_FORM_FIELDS, setErrors);
        }
    };

    return (
        <Dialog open={incomeId != null} onOpenChange={(open) => !open && !saving && onClose()}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>Editar renda</DialogTitle>
                    <DialogDescription>
                        O tipo de contrato não pode ser alterado e a data só pode mudar dentro do mesmo mês.
                    </DialogDescription>
                </DialogHeader>

                {loading || !income ? (
                    <div className="flex justify-center py-10">
                        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                        <IncomeFormFields
                            key={income.id}
                            idPrefix="edit-income"
                            values={values}
                            errors={errors}
                            onChange={patchValues}
                            typeLocked
                            dateBounds={monthBounds(income.referenceDate)}
                            initialBusinessDaysEdited={income.businessDays != null}
                        />

                        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                            <Info className="w-3.5 h-3.5 mt-px shrink-0" />
                            <span>
                                Limpe o valor (ou informe 0) para voltar ao cálculo automático. Os custos percentuais do mês são recalculados ao salvar.
                            </span>
                        </p>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Cancelar</Button>
                            <Button type="submit" disabled={saving}>
                                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                                Salvar
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}
