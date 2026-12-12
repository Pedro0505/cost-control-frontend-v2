"use client";

import { ReactNode } from "react";
import { AlertTriangle, CalendarClock, PiggyBank, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { Card } from "@/shadcn/ui/card";
import { CategoryPeriodAnalytics } from "@/types/cost-category";
import { formatCurrency, formatMonthLong, formatPercent } from "@/utils/cost-analytics-utils";
import { Skeleton } from "@/components/cost-analytics/AnalyticsBlock";

function Kpi({ icon, label, value, hint }: { icon: ReactNode; label: string; value: ReactNode; hint?: ReactNode }) {
    return (
        <Card className="flex flex-col gap-1 rounded-2xl border-slate-100 dark:border-border p-4 shadow-sm">
            <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {icon} {label}
            </p>
            <p className="text-xl font-bold tabular-nums text-slate-800 dark:text-slate-100">{value}</p>
            {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </Card>
    );
}

export function PeriodKpiCards({ data, loading }: { data: CategoryPeriodAnalytics | null; loading: boolean }) {
    if (!data) {
        return (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-[104px]" />)}
            </div>
        );
    }

    const monthsWithCost = data.months.filter(month => month.total > 0).length;

    return (
        <div className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
            <Kpi
                icon={<Wallet className="h-4 w-4 text-indigo-500" />}
                label="Total no período"
                value={formatCurrency(data.total)}
                hint={`${data.costCount} ${data.costCount === 1 ? "custo" : "custos"} · pago ${formatCurrency(data.paid)}`}
            />
            <Kpi
                icon={<CalendarClock className="h-4 w-4 text-emerald-500" />}
                label="Média por mês"
                value={formatCurrency(data.averagePerMonth)}
                hint={`${monthsWithCost} de ${data.monthCount} ${data.monthCount === 1 ? "mês" : "meses"} com gastos`}
            />
            <Kpi
                icon={<PiggyBank className="h-4 w-4 text-sky-500" />}
                label="% da renda"
                value={formatPercent(data.incomePercentage)}
                hint={`Renda no período: ${formatCurrency(data.income)}`}
            />
            <Kpi
                icon={<TrendingUp className="h-4 w-4 text-rose-500" />}
                label="Mês mais caro"
                value={data.highestMonth ? formatCurrency(data.highestMonth.total) : "—"}
                hint={data.highestMonth ? formatMonthLong(data.highestMonth) : undefined}
            />
            <Kpi
                icon={<TrendingDown className="h-4 w-4 text-teal-500" />}
                label="Mês mais barato"
                value={data.lowestMonth ? formatCurrency(data.lowestMonth.total) : "—"}
                hint={data.lowestMonth ? formatMonthLong(data.lowestMonth) : undefined}
            />
            <Kpi
                icon={<AlertTriangle className="h-4 w-4 text-amber-500" />}
                label="Sem categoria"
                value={formatCurrency(data.uncategorizedTotal)}
                hint={data.total > 0 ? `${formatPercent((data.uncategorizedTotal / data.total) * 100)} do total` : undefined}
            />
        </div>
    );
}
