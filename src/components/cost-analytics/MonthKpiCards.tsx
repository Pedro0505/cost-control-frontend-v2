"use client";

import { ReactNode } from "react";
import { CheckCircle2, Gauge, Layers, Repeat, TrendingDown, Wallet } from "lucide-react";
import { Card } from "@/shadcn/ui/card";
import { cn } from "@/lib/utils";
import { CategoryBreakdown } from "@/types/cost-analytics";
import { commitmentLevel, formatCurrency, formatPercent, ratio } from "@/utils/cost-analytics-utils";
import { BlockMessage, Skeleton, SplitBar } from "./AnalyticsBlock";

interface KpiProps {
    title: string;
    icon: ReactNode;
    value: ReactNode;
    detail?: ReactNode;
    footer?: ReactNode;
    className?: string;
    valueClassName?: string;
}

function Kpi({ title, icon, value, detail, footer, className, valueClassName }: KpiProps) {
    return (
        <Card className={cn("flex flex-col gap-2 rounded-2xl border-slate-100 dark:border-border p-4 shadow-sm", className)}>
            <div className="flex items-start gap-2 text-sm font-medium leading-tight text-muted-foreground">
                <span className="mt-px shrink-0">{icon}</span>
                <span>{title}</span>
            </div>
            <div className={cn("text-xl font-bold tabular-nums text-slate-800 dark:text-slate-100 2xl:text-2xl", valueClassName)}>
                {value}
            </div>
            {detail && <div className="text-xs text-muted-foreground">{detail}</div>}
            {footer && <div className="mt-auto pt-1">{footer}</div>}
        </Card>
    );
}

const COMMITMENT_STYLES = {
    ok: {
        card: "border-emerald-200 bg-emerald-50/60 dark:border-emerald-900/60 dark:bg-emerald-950/30",
        value: "text-emerald-600 dark:text-emerald-400",
        bar: "bg-emerald-500",
        label: "Saudável"
    },
    warning: {
        card: "border-amber-200 bg-amber-50/60 dark:border-amber-900/60 dark:bg-amber-950/30",
        value: "text-amber-600 dark:text-amber-400",
        bar: "bg-amber-500",
        label: "Atenção"
    },
    danger: {
        card: "border-red-200 bg-red-50/60 dark:border-red-900/60 dark:bg-red-950/30",
        value: "text-red-600 dark:text-red-400",
        bar: "bg-red-500",
        label: "Crítico"
    }
};

interface Props {
    data: CategoryBreakdown | null;
    loading: boolean;
    error: string | null;
    onRetry: () => void;
}

export function MonthKpiCards({ data, loading, error, onRetry }: Props) {
    if (error) return <BlockMessage tone="error" message={error} onRetry={onRetry} />;

    if (!data) {
        return (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6" aria-busy={loading || undefined}>
                {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-[120px]" />)}
            </div>
        );
    }

    const level = commitmentLevel(data.incomeCommitmentPercentage);
    const commitmentStyle = level ? COMMITMENT_STYLES[level] : null;
    const commitmentWidth = Math.min(100, data.incomeCommitmentPercentage ?? 0);

    return (
        <div className={cn("grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6 transition-opacity", loading && "opacity-60")}>
            <Kpi
                title="Seus gastos"
                icon={<TrendingDown className="h-4 w-4 text-red-500" />}
                value={formatCurrency(data.totalCost)}
                detail="Só a sua parte dos custos"
            />
            <Kpi
                title="Renda do mês"
                icon={<Wallet className="h-4 w-4 text-emerald-500" />}
                value={formatCurrency(data.totalIncome)}
            />
            <Kpi
                title="Renda comprometida"
                icon={<Gauge className="h-4 w-4" />}
                className={commitmentStyle?.card}
                valueClassName={commitmentStyle?.value}
                value={formatPercent(data.incomeCommitmentPercentage)}
                detail={commitmentStyle ? commitmentStyle.label : "Sem renda no mês"}
                footer={commitmentStyle && (
                    <div
                        className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-muted"
                        role="progressbar"
                        aria-label="Renda comprometida"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(commitmentWidth)}
                    >
                        <div className={cn("h-full rounded-full", commitmentStyle.bar)} style={{ width: `${commitmentWidth}%` }} />
                    </div>
                )}
            />
            <Kpi
                title="Pago vs. pendente"
                icon={<CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                value={<span className="text-emerald-600 dark:text-emerald-400">{formatCurrency(data.totalPaid)}</span>}
                detail={<>Pendente: <span className="font-semibold text-amber-600 dark:text-amber-400">{formatCurrency(data.totalPending)}</span></>}
                footer={(
                    <SplitBar
                        left={data.totalPaid}
                        right={data.totalPending}
                        leftClassName="bg-emerald-500"
                        rightClassName="bg-amber-400"
                        label={`${formatPercent(ratio(data.totalPaid, data.totalCost))} pago`}
                    />
                )}
            />
            <Kpi
                title="Recorrente vs. avulso"
                icon={<Repeat className="h-4 w-4 text-blue-500" />}
                value={<span className="text-blue-600 dark:text-blue-400">{formatCurrency(data.recurrentTotal)}</span>}
                detail={<>Avulso: <span className="font-semibold text-violet-600 dark:text-violet-400">{formatCurrency(data.nonRecurrentTotal)}</span></>}
                footer={(
                    <SplitBar
                        left={data.recurrentTotal}
                        right={data.nonRecurrentTotal}
                        leftClassName="bg-blue-500"
                        rightClassName="bg-violet-400"
                        label={`${formatPercent(ratio(data.recurrentTotal, data.totalCost))} recorrente`}
                    />
                )}
            />
            <Kpi
                title="Categorias"
                icon={<Layers className="h-4 w-4 text-indigo-500" />}
                value={data.categoryCount}
                detail={data.categoryCount === 1 ? "categoria com custo" : "categorias com custo"}
            />
        </div>
    );
}
