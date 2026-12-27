"use client";

import { Plus, Undo2, X } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { Checkbox } from "@/shadcn/ui/checkbox";
import { Input } from "@/shadcn/ui/input";
import { Label } from "@/shadcn/ui/label";
import { FieldError } from "@/components/forms/FieldError";
import { newRefundRow, pendingCents, RefundRow, ShareRow } from "@/utils/cost-share-utils";
import { formatBRL, fromCents } from "@/utils/currency-utils";
import { sanitizeDecimalInput } from "@/utils/form-utils";

type Props = {
    row: ShareRow;
    error?: string;
    disabled?: boolean;
    onChange: (refunds: RefundRow[]) => void;
};

export function ShareRefundsEditor({ row, error, disabled, onChange }: Props) {
    const pending = pendingCents(row);

    const update = (key: string, patch: Partial<Omit<RefundRow, "key">>) =>
        onChange(row.refunds.map(refund => (refund.key === key ? { ...refund, ...patch } : refund)));

    return (
        <div className="col-span-12 space-y-2 border-l-2 border-muted pl-3">
            {row.refunds.map((refund, index) => (
                <div key={refund.key} className="flex flex-wrap items-center gap-2">
                    <Undo2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                    <Input
                        type="text"
                        inputMode="decimal"
                        placeholder="0.00"
                        aria-label={`Valor da devolução ${index + 1}`}
                        className="h-9 w-28"
                        disabled={disabled}
                        value={refund.amount}
                        onChange={(e) => update(refund.key, { amount: sanitizeDecimalInput(e.target.value) })}
                    />
                    <Input
                        type="date"
                        aria-label={`Data da devolução ${index + 1}`}
                        className="h-9 w-40"
                        disabled={disabled}
                        value={refund.date}
                        onChange={(e) => update(refund.key, { date: e.target.value })}
                    />
                    <div className="flex items-center gap-2">
                        <Checkbox
                            id={`${refund.key}-anticipated`}
                            checked={refund.anticipated}
                            disabled={disabled}
                            onCheckedChange={(value) => update(refund.key, { anticipated: !!value })}
                        />
                        <Label htmlFor={`${refund.key}-anticipated`} className="cursor-pointer text-sm font-normal">Já antecipei na fatura</Label>
                    </div>
                    <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        aria-label={`Remover devolução ${index + 1}`}
                        disabled={disabled}
                        onClick={() => onChange(row.refunds.filter(item => item.key !== refund.key))}
                    >
                        <X className="h-4 w-4 text-muted-foreground" />
                    </Button>
                </div>
            ))}
            <div className="flex flex-wrap items-center gap-3">
                <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 gap-1.5 px-2"
                    disabled={disabled || pending <= 0}
                    onClick={() => onChange([...row.refunds, newRefundRow(row)])}
                >
                    <Plus className="h-4 w-4" /> Registrar devolução
                </Button>
                {row.refunds.length > 0 && pending >= 0 && (
                    <span className="text-xs text-muted-foreground">
                        {pending === 0 ? "Tudo devolvido" : `Falta devolver ${formatBRL(fromCents(pending))}`}
                    </span>
                )}
            </div>
            <FieldError message={error} />
        </div>
    );
}
