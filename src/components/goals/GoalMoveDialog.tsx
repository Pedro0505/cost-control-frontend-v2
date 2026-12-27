"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shadcn/ui/dialog";
import { Button } from "@/shadcn/ui/button";
import { Input } from "@/shadcn/ui/input";
import { Label } from "@/shadcn/ui/label";
import { FieldError } from "@/components/forms/FieldError";
import { SavingsGoal, SavingsGoalDepositInput } from "@/types/savings-goal";
import { getAmountError, parseDecimal, sanitizeDecimalInput, todayIsoDate } from "@/utils/form-utils";
import { handleFormApiError } from "@/utils/error-handler";
import { formatBRL } from "@/utils/currency-utils";

export type MoveKind = "deposit" | "withdraw";

type Field = "amount" | "date" | "note";
const FIELDS: readonly Field[] = ["amount", "date", "note"];

type Props = {
    goal: SavingsGoal | null;
    kind: MoveKind;
    onClose: () => void;
    onSubmit: (goal: SavingsGoal, input: SavingsGoalDepositInput) => Promise<void>;
};

export function GoalMoveDialog({ goal, kind, onClose, onSubmit }: Props) {
    return (
        <Dialog open={goal !== null} onOpenChange={next => !next && onClose()}>
            <DialogContent className="max-w-md">
                {goal && <MoveForm key={`${goal.id}-${kind}`} goal={goal} kind={kind} onClose={onClose} onSubmit={onSubmit} />}
            </DialogContent>
        </Dialog>
    );
}

function MoveForm({ goal, kind, onClose, onSubmit }: Omit<Props, "goal"> & { goal: SavingsGoal }) {
    const [amount, setAmount] = useState(kind === "deposit" && goal.monthlyNeeded ? String(goal.monthlyNeeded).replace(".", ",") : "");
    const [date, setDate] = useState(todayIsoDate());
    const [note, setNote] = useState("");
    const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
    const [saving, setSaving] = useState(false);
    const withdraw = kind === "withdraw";

    const submit = async () => {
        const amountError = getAmountError(amount) ?? (amount.trim() ? undefined : "Informe o valor.");
        if (amountError) return setErrors({ amount: amountError });
        const value = parseDecimal(amount) ?? 0;
        if (withdraw && value > goal.savedAmount) {
            return setErrors({ amount: `Você só tem ${formatBRL(goal.savedAmount)} nessa meta.` });
        }

        setSaving(true);
        try {
            await onSubmit(goal, { amount: withdraw ? -value : value, date, note: note.trim() || null });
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
                <DialogTitle>{withdraw ? "Retirar da meta" : "Guardar na meta"}</DialogTitle>
                <DialogDescription>
                    {goal.name} · guardado {formatBRL(goal.savedAmount)} de {formatBRL(goal.targetAmount)}
                </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                        <Label htmlFor="move-amount">Valor (R$)</Label>
                        <Input id="move-amount" inputMode="decimal" autoFocus value={amount} onChange={e => setAmount(sanitizeDecimalInput(e.target.value))} />
                        <FieldError message={errors.amount} />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="move-date">Data</Label>
                        <Input id="move-date" type="date" value={date} onChange={e => setDate(e.target.value)} />
                        <FieldError message={errors.date} />
                    </div>
                </div>
                <div className="space-y-1.5">
                    <Label htmlFor="move-note">Observação (opcional)</Label>
                    <Input id="move-note" maxLength={255} placeholder={withdraw ? "Conserto do carro" : "Sobra de dezembro"} value={note} onChange={e => setNote(e.target.value)} />
                    <FieldError message={errors.note} />
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={onClose} disabled={saving}>Cancelar</Button>
                <Button variant={withdraw ? "destructive" : "default"} onClick={submit} disabled={saving}>
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    {withdraw ? "Retirar" : "Guardar"}
                </Button>
            </DialogFooter>
        </>
    );
}
