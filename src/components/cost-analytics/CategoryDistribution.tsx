"use client";

import { useMemo } from "react";
import { Cell, Pie, PieChart, Tooltip } from "recharts";
import { ChevronRight, PieChart as PieChartIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useChartTheme } from "@/hooks/use-chart-theme";
import { CategoryBreakdown, CategoryBreakdownItem, SelectedCategory } from "@/types/cost-analytics";
import {
    buildDonutSlices,
    CategoryColorResolver,
    DonutSlice,
    formatCurrency,
    formatMonthLong,
    formatPercent
} from "@/utils/cost-analytics-utils";
import { AnalyticsCard, BlockMessage, Skeleton, SplitBar } from "./AnalyticsBlock";

interface Props {
    data: CategoryBreakdown | null;
    loading: boolean;
    error: string | null;
    onRetry: () => void;
    colorFor: CategoryColorResolver;
    onSelectCategory: (category: SelectedCategory) => void;
}

function SliceTooltip({ slice }: { slice?: DonutSlice }) {
    if (!slice) return null;
    return (
        <div className="rounded-xl border border-slate-100 dark:border-border bg-card px-3 py-2 text-xs shadow-lg">
            <p className="font-semibold text-slate-800 dark:text-slate-100">{slice.name}</p>
            <p className="tabular-nums text-muted-foreground">
                {formatCurrency(slice.total)} · {formatPercent(slice.share)}
            </p>
        </div>
    );
}

function RankedRow({ item, rank, color, onSelect }: {
    item: CategoryBreakdownItem;
    rank: number;
    color: string;
    onSelect?: () => void;
}) {
    const content = (
        <>
            <span className="w-5 shrink-0 pt-0.5 text-right text-xs font-semibold tabular-nums text-muted-foreground">{rank}</span>
            <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
            <span className="min-w-0 flex-1 space-y-1.5">
                <span className="flex items-baseline justify-between gap-3">
                    <span className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{item.name}</span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                        {formatCurrency(item.total)}
                    </span>
                </span>
                <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground tabular-nums">
                    <span>{formatPercent(item.shareOfCosts)} dos custos</span>
                    <span>{formatPercent(item.shareOfIncome)} da renda</span>
                    <span>{item.costCount} {item.costCount === 1 ? "custo" : "custos"}</span>
                </span>
                <SplitBar
                    left={item.paidAmount}
                    right={item.pendingAmount}
                    leftClassName="bg-emerald-500"
                    rightClassName="bg-amber-400"
                    label={`Pago ${formatCurrency(item.paidAmount)}, pendente ${formatCurrency(item.pendingAmount)}`}
                />
            </span>
            {onSelect && <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}
        </>
    );

    const className = "flex w-full items-start gap-2.5 rounded-xl px-2 py-2.5 text-left";

    if (!onSelect) return <li className={className}>{content}</li>;

    return (
        <li>
            <button
                type="button"
                onClick={onSelect}
                className={cn(className, "transition-colors hover:bg-slate-50 dark:hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring")}
                aria-label={`Ver histórico de ${item.name}`}
            >
                {content}
            </button>
        </li>
    );
}

export function CategoryDistribution({ data, loading, error, onRetry, colorFor, onSelectCategory }: Props) {
    const chartTheme = useChartTheme();
    const slices = useMemo(() => (data ? buildDonutSlices(data.categories) : []), [data]);

    const sliceColor = (slice: DonutSlice) => colorFor(slice.costDescriptionId, slice.others);

    const selectSlice = (slice: DonutSlice | undefined) => {
        if (!slice || slice.others || slice.costDescriptionId === null) return;
        onSelectCategory({ costDescriptionId: slice.costDescriptionId, name: slice.name });
    };

    const renderBody = () => {
        if (error) return <BlockMessage tone="error" message={error} onRetry={onRetry} />;
        if (!data) {
            return (
                <div className="grid gap-6 lg:grid-cols-2">
                    <Skeleton className="mx-auto aspect-square w-full max-w-[300px] rounded-full" />
                    <div className="space-y-3">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-14" />)}</div>
                </div>
            );
        }
        if (data.categories.length === 0) return <BlockMessage message="Nenhum custo neste mês." />;

        return (
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                <div className="relative mx-auto aspect-square w-full max-w-[320px]">
                    <PieChart responsive style={{ width: "100%", height: "100%" }}>
                        <Pie
                            data={slices}
                            dataKey="total"
                            nameKey="name"
                            innerRadius="62%"
                            outerRadius="92%"
                            paddingAngle={slices.length > 1 ? 2 : 0}
                            stroke={chartTheme.dotFill}
                            strokeWidth={2}
                            isAnimationActive={false}
                            onClick={(_, index) => selectSlice(slices[index])}
                        >
                            {slices.map(slice => (
                                <Cell
                                    key={slice.key}
                                    fill={sliceColor(slice)}
                                    cursor={slice.others || slice.costDescriptionId === null ? "default" : "pointer"}
                                />
                            ))}
                        </Pie>
                        <Tooltip
                            content={({ active, payload }) =>
                                active ? <SliceTooltip slice={payload?.[0]?.payload as DonutSlice | undefined} /> : null}
                        />
                    </PieChart>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-xs text-muted-foreground">Seus gastos</span>
                        <span className="text-lg font-bold tabular-nums text-slate-800 dark:text-slate-100">
                            {formatCurrency(data.totalCost)}
                        </span>
                    </div>
                </div>

                <div className="space-y-2">
                    <div className="flex items-center justify-end gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" />Pago</span>
                        <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-400" />Pendente</span>
                    </div>
                    <ol className="max-h-[420px] space-y-0.5 overflow-y-auto pr-1">
                        {data.categories.map((item, index) => (
                            <RankedRow
                                key={item.costDescriptionId ?? "uncategorized"}
                                item={item}
                                rank={index + 1}
                                color={colorFor(item.costDescriptionId)}
                                onSelect={item.costDescriptionId !== null
                                    ? () => onSelectCategory({ costDescriptionId: item.costDescriptionId!, name: item.name })
                                    : undefined}
                            />
                        ))}
                    </ol>
                </div>
            </div>
        );
    };

    return (
        <AnalyticsCard
            title="Distribuição por Categoria"
            icon={<PieChartIcon className="h-5 w-5 text-indigo-500" />}
            subtitle={data ? `${formatMonthLong(data)} · clique numa categoria para ver o histórico` : undefined}
            busy={loading && !!data}
        >
            {renderBody()}
        </AnalyticsCard>
    );
}
