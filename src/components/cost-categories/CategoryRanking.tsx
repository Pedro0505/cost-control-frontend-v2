"use client";

import { Fragment, useState } from "react";
import { Cell, Pie, PieChart, Tooltip } from "recharts";
import { ChevronDown, ChevronRight, Crosshair, Layers } from "lucide-react";
import { cn } from "@/lib/utils";
import { useChartTheme } from "@/hooks/use-chart-theme";
import { CategoryPeriodAnalytics, PeriodCategory } from "@/types/cost-category";
import { formatCurrency, formatPercent } from "@/utils/cost-analytics-utils";
import { AnalyticsCard, BlockMessage, Skeleton } from "@/components/cost-analytics/AnalyticsBlock";
import { categoryKey, PeriodCategoryColor } from "./category-colors";

interface Props {
    data: CategoryPeriodAnalytics | null;
    loading: boolean;
    error: string | null;
    onRetry: () => void;
    colorFor: PeriodCategoryColor;
    focused: PeriodCategory | null;
    onFocus: (category: PeriodCategory | null) => void;
}

export function CategoryRanking({ data, loading, error, onRetry, colorFor, focused, onFocus }: Props) {
    const chartTheme = useChartTheme();
    const [expanded, setExpanded] = useState<Set<string>>(new Set());

    const toggle = (key: string) => setExpanded(prev => {
        const next = new Set(prev);
        if (next.has(key)) next.delete(key); else next.add(key);
        return next;
    });

    const renderBody = () => {
        if (error) return <BlockMessage tone="error" message={error} onRetry={onRetry} />;
        if (!data) return <Skeleton className="h-[360px]" />;
        if (data.categories.length === 0 || data.total === 0) return <BlockMessage message="Nenhum custo neste período." />;

        const slices = data.categories.filter(category => category.total > 0);
        const max = Math.max(...data.categories.map(category => category.total), 0);

        return (
            <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
                <div className="relative mx-auto h-[260px] w-[260px]">
                    <PieChart width={260} height={260}>
                        <Pie
                            data={slices}
                            dataKey="total"
                            nameKey="name"
                            innerRadius={78}
                            outerRadius={120}
                            paddingAngle={1}
                            stroke={chartTheme.dotFill}
                            onClick={(_, index) => {
                                const category = slices[index];
                                onFocus(focused && categoryKey(focused) === categoryKey(category) ? null : category);
                            }}
                        >
                            {slices.map(category => (
                                <Cell
                                    key={categoryKey(category)}
                                    fill={colorFor(category)}
                                    className="cursor-pointer outline-none"
                                    opacity={focused && categoryKey(focused) !== categoryKey(category) ? 0.35 : 1}
                                />
                            ))}
                        </Pie>
                        <Tooltip
                            contentStyle={chartTheme.tooltipContent}
                            itemStyle={chartTheme.tooltipItem}
                            formatter={(value) => formatCurrency(Number(value))}
                        />
                    </PieChart>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-xs text-muted-foreground">Total</span>
                        <span className="text-lg font-bold tabular-nums">{formatCurrency(data.total)}</span>
                        <span className="text-xs text-muted-foreground">{data.categories.length} categorias</span>
                    </div>
                </div>

                <div className="space-y-1">
                    {data.categories.map(category => {
                        const key = categoryKey(category);
                        const open = expanded.has(key);
                        const isFocused = !!focused && categoryKey(focused) === key;
                        return (
                            <Fragment key={key}>
                                <div className={cn("rounded-lg px-2 py-2 transition-colors", isFocused ? "bg-indigo-50 dark:bg-indigo-500/10" : "hover:bg-muted/50")}>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => toggle(key)}
                                            aria-expanded={open}
                                            aria-label={`${open ? "Ocultar" : "Mostrar"} descrições de ${category.name}`}
                                            className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                                        >
                                            {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                        </button>
                                        <span className="h-3 w-3 shrink-0 rounded-sm" style={{ backgroundColor: colorFor(category) }} />
                                        <span className={cn("min-w-0 flex-1 truncate text-sm font-medium", category.uncategorized && "italic text-muted-foreground")}>
                                            {category.name}
                                        </span>
                                        <span className="hidden text-xs text-muted-foreground sm:inline">
                                            média {formatCurrency(category.averagePerMonth)}/mês
                                        </span>
                                        <span className="w-16 text-right text-xs tabular-nums text-muted-foreground">{formatPercent(category.percentage)}</span>
                                        <span className="w-28 text-right text-sm font-semibold tabular-nums">{formatCurrency(category.total)}</span>
                                        <button
                                            type="button"
                                            onClick={() => onFocus(isFocused ? null : category)}
                                            title={isFocused ? "Ver todas no gráfico" : "Ver só esta no gráfico"}
                                            aria-label={isFocused ? "Ver todas no gráfico" : `Ver só ${category.name} no gráfico`}
                                            aria-pressed={isFocused}
                                            className={cn("rounded p-1 hover:bg-muted", isFocused ? "text-indigo-600 dark:text-indigo-300" : "text-muted-foreground")}
                                        >
                                            <Crosshair className="h-4 w-4" />
                                        </button>
                                    </div>
                                    <div className="ml-11 mr-9 mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-muted">
                                        <div className="h-full rounded-full" style={{ width: `${max > 0 ? (category.total / max) * 100 : 0}%`, backgroundColor: colorFor(category) }} />
                                    </div>
                                </div>
                                {open && (
                                    <div className="mb-2 ml-11 mr-9 space-y-1 border-l-2 pl-3" style={{ borderColor: colorFor(category) }}>
                                        <p className="text-xs text-muted-foreground">
                                            {category.costCount} {category.costCount === 1 ? "custo" : "custos"} em {category.monthsWithCost} {category.monthsWithCost === 1 ? "mês" : "meses"} · pago {formatCurrency(category.paid)} · pendente {formatCurrency(category.pending)}
                                        </p>
                                        {category.descriptions.map(description => (
                                            <div key={`${description.id}-${description.name}`} className="flex items-center gap-2 text-sm">
                                                <span className="min-w-0 flex-1 truncate">{description.name}</span>
                                                <span className="text-xs tabular-nums text-muted-foreground">{formatPercent(description.percentageOfCategory)}</span>
                                                <span className="w-28 text-right tabular-nums">{formatCurrency(description.total)}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </Fragment>
                        );
                    })}
                </div>
            </div>
        );
    };

    return (
        <AnalyticsCard
            title="Total por categoria"
            icon={<Layers className="h-5 w-5 text-emerald-500" />}
            subtitle="Clique numa categoria para ver as descrições ou filtrar o gráfico mensal."
            busy={loading && !!data}
        >
            {renderBody()}
        </AnalyticsCard>
    );
}
