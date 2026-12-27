"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shadcn/ui/dialog";
import { Button } from "@/shadcn/ui/button";
import { Checkbox } from "@/shadcn/ui/checkbox";
import { Input } from "@/shadcn/ui/input";
import { Label } from "@/shadcn/ui/label";
import { FieldError } from "@/components/forms/FieldError";
import { CostShareRefundInput, ReceivableItem } from "@/types/cost-share";
import { getAmountError, parseDecimal, sanitizeDecimalInput, todayIsoDate } from "@/utils/form-utils";
import { handleFormApiError } from "@/utils/error-handler";
import { formatBRL, toCents } from "@/utils/currency-utils";

type Field = "amount" | "refundDate";
const FIELDS: readonly Field[] = ["amount", "refundDate"];

type Props = {
    item: ReceivableItem | null;
    onClose: () => void;
    onSubmit: (shareId: number, input: CostShareRefundInput) => Promise<void>;
};

export function RefundDialog({ item, onClose, onSubmit }: Props) {
    return (
        <Dialog open={item !== null} onOpenChange={next => !next && onClose()}>
            <DialogContent className="max-w-md">
                {item && <RefundForm key={item.shareId} item={item} onClose={onClose} onSubmit={onSubmit} />}
            </DialogContent>
        </Dialog>
    );
}

function RefundForm({ item, onClose, onSubmit }: Omit<Props, "item"> & { item: ReceivableItem }) {
    const [amount, setAmount] = useState(item.pendingAmount.toFixed(2).replace(".", ","));
    const [refundDate, setRefundDate] = useState(todayIsoDate());
    const [anticipated, setAnticipated] = useState(false);
    const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
    const [saving, setSaving] = useState(false);

    const submit = async () => {
        const value = parseDecimal(amount) ?? 0;
        const amountError = getAmountError(amount)
            ?? (value <= 0 ? "Informe um valor maior que zero." : undefined)
            ?? (toCents(value) > toCents(item.pendingAmount) ? `Falta devolver só ${formatBRL(item.pendingAmount)}.` : undefined);
        if (amountError) return setErrors({ amount: amountError });

        setSaving(true);
        try {
            await onSubmit(item.shareId, { amount: value, refundDate: refundDate || null, anticipated });
            onClose();
        } catch (error) {
            handleFormApiError(error, FIELDS, setErrors);
        } finally {
            setSaving(false);
        }
    };

    return (
        <>
            <DialogHeader>
                <DialogTitle>Registrar devolução</DialogTitle>
                <DialogDescription>{item.costDescription} · falta devolver {formatBRL(item.pendingAmount)}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                        <Label htmlFor="refund-amount">Valor (R$)</Label>
                        <Input id="refund-amount" inputMode="decimal" autoFocus value={amount} onChange={e => setAmount(sanitizeDecimalInput(e.target.value))} />
                        <FieldError message={errors.amount} />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="refund-date">Data</Label>
                        <Input id="refund-date" type="date" value={refundDate} onChange={e => setRefundDate(e.target.value)} />
                        <FieldError message={errors.refundDate} />
                    </div>
                </div>
                <div className="flex items-start gap-2">
                    <Checkbox id="refund-anticipated" className="mt-0.5" checked={anticipated} onCheckedChange={value => setAnticipated(!!value)} />
                    <div>
                        <Label htmlFor="refund-anticipated" className="cursor-pointer">Já antecipei na fatura</Label>
                        <p className="text-xs text-muted-foreground">O valor sai do que falta pagar nesse gasto.</p>
                    </div>
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={onClose} disabled={saving}>Cancelar</Button>
                <Button onClick={submit} disabled={saving}>
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    Registrar
                </Button>
            </DialogFooter>
        </>
    );
}
