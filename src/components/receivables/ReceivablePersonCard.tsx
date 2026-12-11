"use client";

import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/shadcn/ui/card";
import { Checkbox } from "@/shadcn/ui/checkbox";
import { ReceivablePerson } from "@/types/cost-share";
import { formatBRL } from "@/utils/currency-utils";

type Props = {
    person: ReceivablePerson;
    toggling: Set<number>;
    onToggle: (shareId: number, reimbursed: boolean) => void;
};

export function ReceivablePersonCard({ person, toggling, onToggle }: Props) {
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
                    {person.items.map(item => {
                        const busy = toggling.has(item.shareId);
                        const checkboxId = `share-${item.shareId}`;
                        return (
                            <li key={item.shareId} className="flex items-center gap-3 px-6 py-3">
                                <div className="min-w-0 flex-1">
                                    <p className={cn("truncate text-sm font-medium", item.reimbursed && "text-muted-foreground line-through")}>
                                        {item.costDescription}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {formatBRL(item.amount)} de {formatBRL(item.costAmount)}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    {busy
                                        ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                        : (
                                            <Checkbox
                                                id={checkboxId}
                                                checked={item.reimbursed}
                                                onCheckedChange={(value) => onToggle(item.shareId, !!value)}
                                            />
                                        )}
                                    <label htmlFor={checkboxId} className="cursor-pointer text-sm">Devolveu</label>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            </CardContent>
        </Card>
    );
}
