"use client";

import { useState } from "react";
import { Loader2, PiggyBank, Plus } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { ConfirmDialog } from "@/components/forms/ConfirmDialog";
import { GoalCard } from "@/components/goals/GoalCard";
import { GoalFormDialog } from "@/components/goals/GoalFormDialog";
import { GoalMoveDialog, MoveKind } from "@/components/goals/GoalMoveDialog";
import { useSavingsGoals } from "@/hooks/use-savings-goals";
import { getQueryClient } from "@/lib/query-client";
import { queryKeys } from "@/lib/query-keys";
import { SavingsGoal } from "@/types/savings-goal";
import { formatBRL } from "@/utils/currency-utils";

export default function GoalsPage() {
    const { goals, loading, create, update, remove, move, removeDeposit } = useSavingsGoals();
    const [form, setForm] = useState<{ open: boolean; goal: SavingsGoal | null }>({ open: false, goal: null });
    const [moving, setMoving] = useState<{ goal: SavingsGoal | null; kind: MoveKind }>({ goal: null, kind: "deposit" });
    const [deleting, setDeleting] = useState<SavingsGoal | null>(null);

    const totalSaved = goals.reduce((sum, goal) => sum + goal.savedAmount, 0);
    const monthlyPlan = goals.reduce((sum, goal) => sum + (goal.monthlyNeeded ?? 0), 0);

    const refreshDeposits = (goalId: number) =>
        getQueryClient().invalidateQueries({ queryKey: queryKeys.savingsGoalDeposits(goalId) });

    return (
        <main className="min-h-screen bg-page">
            <section className="w-full border-b border-gray-200 dark:border-border">
                <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                        <div className="space-y-1">
                            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                <PiggyBank className="w-6 h-6 text-indigo-500" /> Metas
                            </h1>
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                Junte dinheiro para objetivos com prazo e acompanhe quanto falta.
                            </p>
                        </div>
                        <Button className="gap-1.5" onClick={() => setForm({ open: true, goal: null })}>
                            <Plus className="h-4 w-4" /> Nova meta
                        </Button>
                    </div>
                    {goals.length > 0 && (
                        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className="rounded-xl border bg-card px-5 py-4 shadow-sm">
                                <dt className="text-xs text-muted-foreground">Total guardado</dt>
                                <dd className="text-xl font-bold tabular-nums">{formatBRL(totalSaved)}</dd>
                            </div>
                            <div className="rounded-xl border bg-card px-5 py-4 shadow-sm">
                                <dt className="text-xs text-muted-foreground">Para cumprir os prazos, guarde por mês</dt>
                                <dd className="text-xl font-bold tabular-nums">{formatBRL(monthlyPlan)}</dd>
                            </div>
                        </dl>
                    )}
                </div>
            </section>

            <div className="max-w-7xl mx-auto px-6 py-8">
                {loading ? (
                    <div className="flex justify-center py-10"><Loader2 className="h-8 w-8 animate-spin text-gray-400" /></div>
                ) : goals.length === 0 ? (
                    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-12 text-center">
                        <PiggyBank className="h-10 w-10 text-muted-foreground" />
                        <p className="font-medium text-slate-700 dark:text-slate-200">Nenhuma meta ainda</p>
                        <p className="text-sm text-muted-foreground">Crie uma meta, como reserva de emergência ou viagem, e registre quanto guarda a cada mês.</p>
                        <Button className="mt-2 gap-1.5" onClick={() => setForm({ open: true, goal: null })}>
                            <Plus className="h-4 w-4" /> Criar primeira meta
                        </Button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {goals.map(goal => (
                            <GoalCard
                                key={goal.id}
                                goal={goal}
                                onMove={(g, kind) => setMoving({ goal: g, kind })}
                                onEdit={g => setForm({ open: true, goal: g })}
                                onDelete={setDeleting}
                                onRemoveDeposit={async (g, depositId) => {
                                    await removeDeposit(g.id, depositId);
                                    await refreshDeposits(g.id);
                                }}
                            />
                        ))}
                    </div>
                )}
            </div>

            <GoalFormDialog
                open={form.open}
                goal={form.goal}
                onClose={() => setForm({ open: false, goal: null })}
                onSubmit={input => (form.goal ? update(form.goal.id, input) : create(input))}
            />

            <GoalMoveDialog
                goal={moving.goal}
                kind={moving.kind}
                onClose={() => setMoving(prev => ({ ...prev, goal: null }))}
                onSubmit={async (goal, input) => {
                    await move(goal.id, input);
                    await refreshDeposits(goal.id);
                }}
            />

            <ConfirmDialog
                open={deleting !== null}
                title="Excluir meta?"
                description="A meta e todo o histórico de valores guardados serão apagados."
                confirmLabel="Excluir"
                onCancel={() => setDeleting(null)}
                onConfirm={() => remove(deleting!.id)}
            />
        </main>
    );
}
