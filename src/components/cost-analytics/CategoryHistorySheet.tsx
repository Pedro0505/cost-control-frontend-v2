"use client";

import { useMemo } from "react";
import { Area, CartesianGrid, ComposedChart, ReferenceLine, Tooltip, XAxis, YAxis } from "recharts";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/shadcn/ui/sheet";
import { useChartTheme } from "@/hooks/use-chart-theme";
import { useCategoryHistory } from "@/hooks/use-cost-analytics";
import { AnalyticsPeriod, CategoryHistoryMonth, SelectedCategory } from "@/types/cost-analytics";
import {
    CategoryColorResolver,
    formatCompactCurrency,
    formatCurrency,
    formatMonthLong,
    formatMonthShort,
    formatPercent
} from "@/utils/cost-analytics-utils";
import { BlockMessage, Skeleton } from "./AnalyticsBlock";

interface Props {
    category: SelectedCategory | null;
    period: AnalyticsPeriod | null;
    colorFor: CategoryColorResolver;
    onClose: () => void;
}

interface Row extends CategoryHistoryMonth {
    label: string;
}

function HistoryTooltip({ row }: { row?: Row }) {
    if (!row) return null;
    return (
        <div className="min-w-[200px] rounded-xl border border-slate-100 dark:border-border bg-card p-3 text-xs shadow-lg tabular-nums">
            <p className="mb-2 border-b border-slate-100 dark:border-border pb-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                {formatMonthLong(row)}
            </p>
            <div className="space-y-1">
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Total</span><span className="font-semibold">{formatCurrency(row.total)}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Pago</span><span className="font-semibold text-emerald-600 dark:text-emerald-400">{formatCurrency(row.paidAmount)}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Pendente</span><span className="font-semibold text-amber-600 dark:text-amber-400">{formatCurrency(row.pendingAmount)}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">% dos custos do mês</span><span className="font-semibold">{formatPercent(row.shareOfMonthCosts)}</span></div>
            </div>
        </div>
    );
}

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
    return (
        <div className="rounded-xl border border-slate-100 dark:border-border p-3">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-1 text-base font-bold tabular-nums text-slate-800 dark:text-slate-100">{value}</p>
            {detail && <p className="text-xs text-muted-foreground tabular-nums">{detail}</p>}
        </div>
    );
}

export function CategoryHistorySheet({ category, period, colorFor, onClose }: Props) {
    const chartTheme = useChartTheme();
    const { data, loading, error, retry } = useCategoryHistory(category?.costDescriptionId ?? null, period);
    const history = data && category && data.costDescriptionId === category.costDescriptionId ? data : null;
    const color = colorFor(category?.costDescriptionId ?? null);
    const gradientId = `history-gradient-${category?.costDescriptionId ?? "none"}`;

    const rows = useMemo<Row[]>(
        () => history?.months.map(month => ({ ...month, label: formatMonthShort(month) })) ?? [],
        [history]
    );

    const renderBody = () => {
        if (error) return <BlockMessage tone="error" message={error} onRetry={retry} />;
        if (!history || (loading && !history)) {
            return (
                <div className="space-y-4">
                    <Skeleton className="h-[260px]" />
                    <div className="grid grid-cols-2 gap-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-[72px]" />)}</div>
                </div>
            );
        }
        if (history.monthsWithCost === 0) return <BlockMessage message="Nenhum custo desta categoria no período." />;

        return (
            <div className="space-y-6">
                <div className="h-[260px] w-full">
                    <ComposedChart responsive style={{ width: "100%", height: "100%" }} data={rows} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
                        <defs>
                            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor={color} stopOpacity={0.35} />
                                <stop offset="95%" stopColor={color} stopOpacity={0.02} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartTheme.grid} />
                        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: chartTheme.axis, fontSize: 11 }} interval="preserveStartEnd" minTickGap={10} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: chartTheme.axis, fontSize: 11 }} width={64} tickFormatter={(value: number) => formatCompactCurrency(value)} />
                        <Tooltip
                            cursor={{ stroke: chartTheme.cursor, strokeDasharray: "4 4" }}
                            content={({ active, payload }) => active ? <HistoryTooltip row={payload?.[0]?.payload as Row | undefined} /> : null}
                        />
                        <ReferenceLine
                            y={history.monthlyAverage}
                            stroke={chartTheme.axis}
                            strokeDasharray="6 4"
                            label={{ value: `Média ${formatCompactCurrency(history.monthlyAverage)}`, position: "insideTopRight", fill: chartTheme.axis, fontSize: 11 }}
                        />
                        <Area
                            type="monotone"
                            dataKey="total"
                            name="Total"
                            stroke={color}
                            strokeWidth={2.5}
                            fill={`url(#${gradientId})`}
                            dot={{ r: 3, fill: chartTheme.dotFill, stroke: color, strokeWidth: 2 }}
                            activeDot={{ r: 5 }}
                            isAnimationActive={false}
                        />
                    </ComposedChart>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <Stat label="Total no período" value={formatCurrency(history.total)} />
                    <Stat label="Meses com custo" value={`${history.monthsWithCost} de ${history.months.length}`} />
                    <Stat label="Média (meses com custo)" value={formatCurrency(history.monthlyAverage)} />
                    <Stat label="Média do período" value={formatCurrency(history.averageOverPeriod)} />
                    <Stat
                        label="Maior gasto"
                        value={history.highestMonth ? formatCurrency(history.highestMonth.total) : "—"}
                        detail={history.highestMonth ? formatMonthLong(history.highestMonth) : undefined}
                    />
                    <Stat
                        label="Menor gasto"
                        value={history.lowestMonth ? formatCurrency(history.lowestMonth.total) : "—"}
                        detail={history.lowestMonth ? formatMonthLong(history.lowestMonth) : undefined}
                    />
                </div>
            </div>
        );
    };

    return (
        <Sheet open={!!category} onOpenChange={(open) => !open && onClose()}>
            <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
                <SheetHeader className="mb-6 text-left">
                    <SheetTitle className="flex items-center gap-2">
                        <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                        <span className="truncate">{category?.name}</span>
                    </SheetTitle>
                    <SheetDescription>
                        {period ? `Histórico de ${formatMonthShort(period.start)} a ${formatMonthShort(period.end)}` : "Histórico da categoria"}
                    </SheetDescription>
                </SheetHeader>
                {renderBody()}
            </SheetContent>
        </Sheet>
    );
}
