"use client";

import { useState } from "react";
import { ArrowRightLeft, CalendarClock, CheckCircle2, Circle, Loader2, Tag, Wallet, Hourglass } from "lucide-react";
import { useCostsByPayment } from "@/hooks/use-costs-by-payment";
import { InstallmentBadge } from "@/components/costs/InstallmentBadge";
import { Cost } from "@/types/cost";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shadcn/ui/table";
import { SummaryCard } from "@/components/summary/SummaryCards";
import { AnticipatedHint } from "@/components/costs/AnticipatedHint";
import { CostSharesIndicator } from "@/components/costs/CostSharesIndicator";
import { unpaidOf } from "@/utils/cost-share-utils";
import { formatBRL } from "@/utils/currency-utils";
import { formatDateString, shortMonthYearLabel } from "@/utils/date-utils";

type Props = {
    year: number;
    month: number;
};

const sum = (costs: Cost[]) => costs.reduce((total, cost) => total + (cost.amount ?? 0), 0);

const comparePayment = (a: Cost, b: Cost) => {
    if (a.paid !== b.paid) return a.paid ? 1 : -1;
    if (a.paymentDate && b.paymentDate) return a.paymentDate.localeCompare(b.paymentDate) || (b.amount ?? 0) - (a.amount ?? 0);
    if (a.paymentDate) return -1;
    if (b.paymentDate) return 1;
    return (b.amount ?? 0) - (a.amount ?? 0);
};

export function PaymentViewSection({ year, month }: Props) {
    const { costs, loading, togglePaid } = useCostsByPayment(year, month);
    const [pending, setPending] = useState<Set<number>>(() => new Set());

    const isFromOtherMonth = (cost: Cost) => cost.referenceYear !== year || cost.referenceMonth !== month;
    const sorted = [...costs].sort(comparePayment);
    const total = sum(costs);
    const unpaid = costs.reduce((value, cost) => value + unpaidOf(cost), 0);
    const fromOtherMonths = costs.filter(isFromOtherMonth);
    const monthLabel = shortMonthYearLabel(year, month);

    const handleToggle = async (cost: Cost) => {
        if (pending.has(cost.id)) return;
        setPending(prev => new Set(prev).add(cost.id));
        try {
            await togglePaid(cost);
        } catch {
            return;
        } finally {
            setPending(prev => {
                const next = new Set(prev);
                next.delete(cost.id);
                return next;
            });
        }
    };

    return (
        <section className="w-full bg-page pb-10">
            <div className="max-w-7xl mx-auto px-6 pt-8 space-y-6">
                <div>
                    <h2 className="text-xl font-bold text-gray-700 dark:text-slate-200">Pagamentos de {monthLabel}</h2>
                    <p className="text-sm text-muted-foreground">
                        Gastos agrupados pelo mês em que são pagos. Os sem data de pagamento contam no próprio mês do gasto.
                        O saldo e a renda continuam sendo calculados pelo mês do gasto.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <SummaryCard title="Total a pagar no mês" value={formatBRL(total)} color="blue" icon={<Wallet className="h-4 w-4" />}
                        hint={`${costs.length} ${costs.length === 1 ? "gasto" : "gastos"}`} />
                    <SummaryCard title="Já pago" value={formatBRL(total - unpaid)} color="green" icon={<CheckCircle2 className="h-4 w-4" />} />
                    <SummaryCard title="Falta pagar" value={formatBRL(unpaid)} color="orange" icon={<Hourglass className="h-4 w-4" />} />
                    <SummaryCard title="Vindo de outros meses" value={formatBRL(sum(fromOtherMonths))} color="violet" icon={<ArrowRightLeft className="h-4 w-4" />}
                        hint={`${fromOtherMonths.length} ${fromOtherMonths.length === 1 ? "gasto lançado" : "gastos lançados"} em outro mês`} />
                </div>

                <div className="bg-card rounded-xl shadow-sm border overflow-hidden">
                    {loading && costs.length === 0 ? (
                        <div className="flex justify-center py-10">
                            <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                        </div>
                    ) : costs.length === 0 ? (
                        <p className="px-6 py-10 text-center text-sm text-muted-foreground">Nenhum pagamento previsto para {monthLabel}.</p>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Pagamento</TableHead>
                                    <TableHead>Descrição</TableHead>
                                    <TableHead>Categoria</TableHead>
                                    <TableHead>Gasto de</TableHead>
                                    <TableHead>Valor (R$)</TableHead>
                                    <TableHead className="text-center">Pago</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {sorted.map(cost => {
                                    const paidStyle = cost.paid ? "line-through decoration-2 text-muted-foreground" : "";
                                    const otherMonth = isFromOtherMonth(cost);
                                    const busy = pending.has(cost.id);
                                    const Icon = busy ? Loader2 : cost.paid ? CheckCircle2 : Circle;
                                    return (
                                        <TableRow key={cost.id} className={cost.paid ? "bg-muted/30" : undefined}>
                                            <TableCell className={`tabular-nums ${paidStyle}`}>
                                                {cost.paymentDate ? (
                                                    <span className="inline-flex items-center gap-1.5">
                                                        <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" />
                                                        {formatDateString(cost.paymentDate)}
                                                    </span>
                                                ) : <span className="text-xs text-muted-foreground">Sem data</span>}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                <span className="inline-flex items-center gap-2">
                                                    <span className={paidStyle}>{cost.description}</span>
                                                    <InstallmentBadge cost={cost} />
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                {cost.costCategoryName ? (
                                                    <span className="inline-flex max-w-[180px] items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                                                        <Tag className="h-3 w-3 shrink-0" />
                                                        <span className="truncate">{cost.costCategoryName}</span>
                                                    </span>
                                                ) : <span className="text-xs text-muted-foreground">—</span>}
                                            </TableCell>
                                            <TableCell>
                                                <span className={otherMonth
                                                    ? "inline-flex rounded-full bg-violet-50 px-2 py-0.5 text-xs font-medium text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
                                                    : "text-xs text-muted-foreground"}>
                                                    {shortMonthYearLabel(cost.referenceYear, cost.referenceMonth)}
                                                </span>
                                            </TableCell>
                                            <TableCell className={paidStyle}>
                                                {cost.sharedAmount > 0 ? (
                                                    <div className="flex flex-col gap-1">
                                                        <span>
                                                            {formatBRL(cost.amount)}
                                                            <span className="text-muted-foreground"> · sua parte {formatBRL(cost.ownAmount)}</span>
                                                        </span>
                                                        <CostSharesIndicator cost={cost} />
                                                        <AnticipatedHint cost={cost} />
                                                    </div>
                                                ) : formatBRL(cost.amount)}
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <button
                                                    type="button"
                                                    role="switch"
                                                    aria-checked={cost.paid}
                                                    aria-label={cost.paid ? "Marcar como não pago" : "Marcar como pago"}
                                                    disabled={busy}
                                                    onClick={() => handleToggle(cost)}
                                                    className={`inline-flex min-w-[68px] items-center justify-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-wait disabled:opacity-70 ${cost.paid
                                                        ? "border-green-200 bg-green-50 text-green-700 hover:bg-green-100 dark:border-green-500/30 dark:bg-green-500/15 dark:text-green-300"
                                                        : "border-dashed text-muted-foreground hover:border-green-300 hover:text-green-700 dark:hover:text-green-300"}`}
                                                >
                                                    <Icon className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} />
                                                    {cost.paid ? "Sim" : "Não"}
                                                </button>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    )}
                </div>
            </div>
        </section>
    );
}
