"use client";

import { CheckCircle2, Clock, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/shadcn/ui/dropdown-menu";
import { Cost } from "@/types/cost";
import { formatBRL } from "@/utils/currency-utils";

export function CostSharesIndicator({ cost }: { cost: Cost }) {
    const pending = cost.pendingReimbursement > 0;
    const count = cost.shares.length;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    type="button"
                    aria-label={`Ver divisão com ${count} ${count === 1 ? "pessoa" : "pessoas"}`}
                    className={cn(
                        "inline-flex w-fit items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        pending
                            ? "border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300"
                            : "border-green-300 bg-green-50 text-green-700 hover:bg-green-100 dark:border-green-500/40 dark:bg-green-500/10 dark:text-green-300"
                    )}
                >
                    <Users className="h-3 w-3" />
                    {count}
                    <span>·</span>
                    {pending ? `${formatBRL(cost.pendingReimbursement)} a receber` : "tudo devolvido"}
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-72">
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                    Dividido com outras pessoas
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <ul className="space-y-1 px-2 py-1">
                    {cost.shares.map(share => (
                        <li key={share.id} className="flex items-center gap-2 text-sm">
                            {share.reimbursed
                                ? <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600 dark:text-green-400" aria-label="Devolveu" />
                                : <Clock className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-label="Pendente" />}
                            <span className="flex-1 truncate">{share.personName}</span>
                            <span className="text-right">
                                <span className="block font-medium">{formatBRL(share.amount)}</span>
                                {!share.reimbursed && share.refundedAmount > 0 && (
                                    <span className="block text-xs text-muted-foreground">falta {formatBRL(share.pendingAmount)}</span>
                                )}
                            </span>
                        </li>
                    ))}
                </ul>
                <DropdownMenuSeparator />
                <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 px-2 py-1 text-xs">
                    <dt className="text-muted-foreground">Total pago</dt>
                    <dd className="text-right">{formatBRL(cost.amount)}</dd>
                    <dt className="text-muted-foreground">Outras pessoas</dt>
                    <dd className="text-right">{formatBRL(cost.sharedAmount)}</dd>
                    <dt className="text-muted-foreground">Sua parte</dt>
                    <dd className="text-right font-semibold">{formatBRL(cost.ownAmount)}</dd>
                    <dt className="text-muted-foreground">Pendente</dt>
                    <dd className={cn("text-right", pending && "font-semibold text-amber-600 dark:text-amber-400")}>{formatBRL(cost.pendingReimbursement)}</dd>
                </dl>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
