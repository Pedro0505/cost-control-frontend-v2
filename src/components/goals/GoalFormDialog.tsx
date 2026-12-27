"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shadcn/ui/dialog";
import { Button } from "@/shadcn/ui/button";
import { Input } from "@/shadcn/ui/input";
import { Label } from "@/shadcn/ui/label";
import { FieldError } from "@/components/forms/FieldError";
import { SavingsGoal, SavingsGoalInput } from "@/types/savings-goal";
import { getAmountError, parseDecimal, sanitizeDecimalInput } from "@/utils/form-utils";
import { handleFormApiError } from "@/utils/error-handler";

type Field = "name" | "targetAmount" | "deadline";
const FIELDS: readonly Field[] = ["name", "targetAmount", "deadline"];

type Props = {
    open: boolean;
    goal: SavingsGoal | null;
    onClose: () => void;
    onSubmit: (input: SavingsGoalInput) => Promise<void>;
};

export function GoalFormDialog({ open, goal, onClose, onSubmit }: Props) {
    return (
        <Dialog open={open} onOpenChange={next => !next && onClose()}>
            <DialogContent className="max-w-md">
                {open && <GoalForm key={goal?.id ?? "new"} goal={goal} onClose={onClose} onSubmit={onSubmit} />}
            </DialogContent>
        </Dialog>
    );
}

function GoalForm({ goal, onClose, onSubmit }: Omit<Props, "open">) {
    const [name, setName] = useState(goal?.name ?? "");
    const [target, setTarget] = useState(goal ? String(goal.targetAmount).replace(".", ",") : "");
    const [deadline, setDeadline] = useState(goal?.deadline?.slice(0, 7) ?? "");
    const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
    const [saving, setSaving] = useState(false);

    const submit = async () => {
        const local: Partial<Record<Field, string>> = {};
        if (!name.trim()) local.name = "Informe o nome da meta.";
        local.targetAmount = getAmountError(target) ?? (target.trim() ? undefined : "Informe o valor da meta.");
        if (local.name || local.targetAmount) return setErrors(local);

        setSaving(true);
        try {
            await onSubmit({
                name: name.trim(),
                targetAmount: parseDecimal(target) ?? 0,
                deadline: deadline ? lastDayOf(deadline) : null
            });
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
                <DialogTitle>{goal ? "Editar meta" : "Nova meta"}</DialogTitle>
                <DialogDescription>Quanto você quer juntar e até quando.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
                <div className="space-y-1.5">
                    <Label htmlFor="goal-name">Nome</Label>
                    <Input id="goal-name" placeholder="Reserva de emergência" maxLength={100} value={name} onChange={e => setName(e.target.value)} />
                    <FieldError message={errors.name} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                        <Label htmlFor="goal-target">Valor (R$)</Label>
                        <Input id="goal-target" inputMode="decimal" placeholder="20000" value={target} onChange={e => setTarget(sanitizeDecimalInput(e.target.value))} />
                        <FieldError message={errors.targetAmount} />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="goal-deadline">Prazo (opcional)</Label>
                        <Input id="goal-deadline" type="month" value={deadline} onChange={e => setDeadline(e.target.value)} />
                        <FieldError message={errors.deadline} />
                    </div>
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={onClose} disabled={saving}>Cancelar</Button>
                <Button onClick={submit} disabled={saving}>
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    {goal ? "Salvar" : "Criar meta"}
                </Button>
            </DialogFooter>
        </>
    );
}

function lastDayOf(yearMonth: string): string {
    const [year, month] = yearMonth.split("-").map(Number);
    const day = new Date(year, month, 0).getDate();
    return `${yearMonth}-${String(day).padStart(2, "0")}`;
}
