"use client";

import { useState } from "react";
import { ChevronDown, Loader2, Minus, MoreHorizontal, Pencil, PiggyBank, Plus, Trash2, Trophy, X } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/shadcn/ui/dropdown-menu";
import { SavingsGoal } from "@/types/savings-goal";
import { useSavingsGoalDeposits } from "@/hooks/use-savings-goals";
import { formatBRL } from "@/utils/currency-utils";
import { formatDateString } from "@/utils/date-utils";
import { deadlineLabel, goalStatusText, goalTone } from "@/utils/savings-goal-utils";
import { cn } from "@/lib/utils";
import { MoveKind } from "@/components/goals/GoalMoveDialog";

type Props = {
    goal: SavingsGoal;
    onMove: (goal: SavingsGoal, kind: MoveKind) => void;
    onEdit: (goal: SavingsGoal) => void;
    onDelete: (goal: SavingsGoal) => void;
    onRemoveDeposit: (goal: SavingsGoal, depositId: number) => Promise<void>;
};

const TONES = {
    done: { bar: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-300" },
    late: { bar: "bg-amber-500", text: "text-amber-700 dark:text-amber-300" },
    onTrack: { bar: "bg-indigo-500", text: "text-muted-foreground" }
};

export function GoalCard({ goal, onMove, onEdit, onDelete, onRemoveDeposit }: Props) {
    const [historyOpen, setHistoryOpen] = useState(false);
    const tone = TONES[goalTone(goal)];
    const Icon = goal.achieved ? Trophy : PiggyBank;

    return (
        <article className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-sm">
            <header className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", goal.achieved ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300")}>
                        <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                        <h3 className="truncate font-semibold text-slate-800 dark:text-slate-100">{goal.name}</h3>
                        <p className="text-xs text-muted-foreground">
                            {goal.deadline ? `Até ${deadlineLabel(goal.deadline)}` : "Sem prazo"}
                        </p>
                    </div>
                </div>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Mais ações">
                            <MoreHorizontal className="h-4 w-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem className="gap-2" onSelect={() => onEdit(goal)}>
                            <Pencil className="h-4 w-4" /> Editar meta
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="gap-2 text-red-600 focus:text-red-600 dark:text-red-400" onSelect={() => onDelete(goal)}>
                            <Trash2 className="h-4 w-4" /> Excluir meta
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </header>

            <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                    <span className="text-2xl font-bold tabular-nums text-slate-800 dark:text-slate-100">{formatBRL(goal.savedAmount)}</span>
                    <span className="text-sm tabular-nums text-muted-foreground">de {formatBRL(goal.targetAmount)}</span>
                </div>
                <div
                    className="h-2.5 overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={goal.progressPercentage}
                    aria-label={`Progresso de ${goal.name}`}
                >
                    <div className={cn("h-full rounded-full transition-all", tone.bar)} style={{ width: `${goal.progressPercentage}%` }} />
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={tone.text}>{goalStatusText(goal)}</span>
                    <span className="tabular-nums font-medium text-muted-foreground">{goal.progressPercentage.toLocaleString("pt-BR")}%</span>
                </div>
            </div>

            <div className="flex gap-2">
                <Button size="sm" className="flex-1 gap-1.5" onClick={() => onMove(goal, "deposit")}>
                    <Plus className="h-4 w-4" /> Guardar
                </Button>
                <Button size="sm" variant="outline" className="flex-1 gap-1.5" disabled={goal.savedAmount <= 0} onClick={() => onMove(goal, "withdraw")}>
                    <Minus className="h-4 w-4" /> Retirar
                </Button>
            </div>

            <div>
                <button
                    type="button"
                    className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                    aria-expanded={historyOpen}
                    onClick={() => setHistoryOpen(open => !open)}
                >
                    <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", historyOpen && "rotate-180")} />
                    Histórico
                </button>
                {historyOpen && <GoalHistory goal={goal} onRemove={onRemoveDeposit} />}
            </div>
        </article>
    );
}

function GoalHistory({ goal, onRemove }: { goal: SavingsGoal; onRemove: Props["onRemoveDeposit"] }) {
    const { deposits, loading } = useSavingsGoalDeposits(goal.id, true);
    const [removing, setRemoving] = useState<number | null>(null);

    if (loading && deposits.length === 0) {
        return <div className="flex justify-center py-3"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>;
    }
    if (deposits.length === 0) {
        return <p className="py-3 text-xs text-muted-foreground">Nada guardado ainda.</p>;
    }

    const remove = async (depositId: number) => {
        setRemoving(depositId);
        try {
            await onRemove(goal, depositId);
        } catch {
            return;
        } finally {
            setRemoving(null);
        }
    };

    return (
        <ul className="mt-2 divide-y rounded-lg border text-sm">
            {deposits.map(deposit => (
                <li key={deposit.id} className="flex items-center gap-3 px-3 py-2">
                    <span className="w-20 shrink-0 tabular-nums text-xs text-muted-foreground">{formatDateString(deposit.date)}</span>
                    <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{deposit.note}</span>
                    <span className={cn("tabular-nums font-medium", deposit.amount < 0 ? "text-red-600 dark:text-red-400" : "text-emerald-700 dark:text-emerald-300")}>
                        {deposit.amount < 0 ? "−" : "+"}{formatBRL(Math.abs(deposit.amount))}
                    </span>
                    <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        aria-label="Remover movimentação"
                        disabled={removing !== null}
                        onClick={() => remove(deposit.id)}
                    >
                        {removing === deposit.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
                    </Button>
                </li>
            ))}
        </ul>
    );
}
