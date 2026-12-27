"use client";

import { Loader2, Plus, Undo2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/shadcn/ui/card";
import { Button } from "@/shadcn/ui/button";
import { ReceivableItem, ReceivablePerson } from "@/types/cost-share";
import { formatBRL } from "@/utils/currency-utils";
import { formatDateString } from "@/utils/date-utils";

type Props = {
    person: ReceivablePerson;
    removing: Set<number>;
    onRefund: (item: ReceivableItem) => void;
    onRemoveRefund: (refundId: number) => void;
};

export function ReceivablePersonCard({ person, removing, onRefund, onRemoveRefund }: Props) {
    const settled = person.pending <= 0;

    return (
        <Card className="overflow-hidden">
            <CardHeader className="space-y-3 pb-3">
                <div className="flex items-center justify-between gap-3">
                    <CardTitle className="truncate text-base font-bold text-slate-800 dark:text-slate-100">
                        {person.personName}
                    </CardTitle>
                    <span
                        className={cn(
                            "shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold",
                            settled
                                ? "bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-300"
                                : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
                        )}
                    >
                        {settled ? "Quitado" : "Pendente"}
                    </span>
                </div>
                <dl className="grid grid-cols-3 gap-2 text-sm">
                    <div>
                        <dt className="text-xs text-muted-foreground">Total</dt>
                        <dd className="font-semibold">{formatBRL(person.total)}</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-muted-foreground">Recebido</dt>
                        <dd className="font-semibold text-green-600 dark:text-green-400">{formatBRL(person.reimbursed)}</dd>
                    </div>
                    <div>
                        <dt className="text-xs text-muted-foreground">Pendente</dt>
                        <dd className={cn("font-semibold", settled ? "text-muted-foreground" : "text-amber-600 dark:text-amber-400")}>
                            {formatBRL(person.pending)}
                        </dd>
                    </div>
                </dl>
            </CardHeader>
            <CardContent className="p-0">
                <ul className="divide-y border-t">
                    {person.items.map(item => (
                        <li key={item.shareId} className="space-y-2 px-6 py-3">
                            <div className="flex items-center gap-3">
                                <div className="min-w-0 flex-1">
                                    <p className={cn("truncate text-sm font-medium", item.reimbursed && "text-muted-foreground line-through")}>
                                        {item.costDescription}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {formatBRL(item.amount)} de {formatBRL(item.costAmount)}
                                        {!item.reimbursed && item.refundedAmount > 0 && ` · falta ${formatBRL(item.pendingAmount)}`}
                                    </p>
                                </div>
                                {item.reimbursed
                                    ? <span className="text-xs font-medium text-green-600 dark:text-green-400">Devolvido</span>
                                    : (
                                        <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => onRefund(item)}>
                                            <Plus className="h-4 w-4" /> Devolução
                                        </Button>
                                    )}
                            </div>
                            {item.refunds.length > 0 && (
                                <ul className="space-y-1 border-l-2 border-muted pl-3">
                                    {item.refunds.map(refund => (
                                        <li key={refund.id} className="flex items-center gap-2 text-xs text-muted-foreground">
                                            <Undo2 className="h-3.5 w-3.5 shrink-0 text-green-600 dark:text-green-400" />
                                            <span className="flex-1">
                                                <span className="font-medium text-foreground">{formatBRL(refund.amount)}</span>
                                                {refund.refundDate && ` em ${formatDateString(refund.refundDate)}`}
                                                {refund.anticipated && " · antecipado na fatura"}
                                            </span>
                                            <button
                                                type="button"
                                                aria-label={`Remover devolução de ${formatBRL(refund.amount)}`}
                                                disabled={removing.has(refund.id)}
                                                onClick={() => onRemoveRefund(refund.id)}
                                                className="rounded p-1 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                            >
                                                {removing.has(refund.id) ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <X className="h-3.5 w-3.5" />}
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </li>
                    ))}
                </ul>
            </CardContent>
        </Card>
    );
}
