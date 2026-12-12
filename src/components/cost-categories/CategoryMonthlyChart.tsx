"use client";

import { useMemo } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3, X } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { useChartTheme } from "@/hooks/use-chart-theme";
import { CategoryPeriodAnalytics, PeriodCategory } from "@/types/cost-category";
import { formatCompactCurrency, formatCurrency, formatMonthLong, formatMonthShort, formatPercent } from "@/utils/cost-analytics-utils";
import { AnalyticsCard, BlockMessage, Skeleton } from "@/components/cost-analytics/AnalyticsBlock";
import { categoryKey, PeriodCategoryColor } from "./category-colors";

const INCOME_COLOR = "#0ea5e9";

interface Row {
    index: number;
    label: string;
    income: number;
    [key: string]: number | string;
}

interface Props {
    data: CategoryPeriodAnalytics | null;
    loading: boolean;
    error: string | null;
    onRetry: () => void;
    colorFor: PeriodCategoryColor;
    focused: PeriodCategory | null;
    onClearFocus: () => void;
}

function MonthTooltip({ row, data, categories, colorFor }: {
    row?: Row;
    data: CategoryPeriodAnalytics;
    categories: PeriodCategory[];
    colorFor: PeriodCategoryColor;
}) {
    if (!row) return null;
    const month = data.months[row.index];
    const items = categories
        .map(category => ({ category, value: category.monthly[row.index] ?? 0 }))
        .filter(item => item.value !== 0)
        .sort((a, b) => b.value - a.value);
    return (
        <div className="min-w-[230px] max-w-[300px] rounded-xl border border-slate-100 dark:border-border bg-card p-3 text-xs shadow-lg">
            <p className="mb-2 border-b border-slate-100 dark:border-border pb-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                {formatMonthLong(month)}
            </p>
            <div className="space-y-1.5">
                {items.length === 0 && <p className="text-muted-foreground">Sem custos</p>}
                {items.map(({ category, value }) => (
                    <div key={categoryKey(category)} className="flex items-center justify-between gap-3">
                        <span className="flex min-w-0 items-center gap-2">
                            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: colorFor(category) }} />
                            <span className="truncate text-slate-600 dark:text-slate-300">{category.name}</span>
                        </span>
                        <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-50">{formatCurrency(value)}</span>
                    </div>
                ))}
            </div>
            <div className="mt-2 space-y-1 border-t border-slate-100 dark:border-border pt-2 tabular-nums">
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Total do mês</span><span className="font-semibold">{formatCurrency(month.total)}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Renda</span><span className="font-semibold" style={{ color: INCOME_COLOR }}>{formatCurrency(month.income)}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">% da renda</span><span className="font-semibold">{formatPercent(month.incomePercentage)}</span></div>
            </div>
        </div>
    );
}

export function CategoryMonthlyChart({ data, loading, error, onRetry, colorFor, focused, onClearFocus }: Props) {
    const chartTheme = useChartTheme();
    const categories = useMemo(
        () => (data ? (focused ? data.categories.filter(c => categoryKey(c) === categoryKey(focused)) : data.categories) : []),
        [data, focused]
    );

    const rows = useMemo<Row[]>(() => {
        if (!data) return [];
        return data.months.map((month, index) => {
            const row: Row = { index, label: formatMonthShort(month), income: month.income };
            categories.forEach(category => {
                row[categoryKey(category)] = category.monthly[index] ?? 0;
            });
            return row;
        });
    }, [data, categories]);

    const renderBody = () => {
        if (error) return <BlockMessage tone="error" message={error} onRetry={onRetry} />;
        if (!data) return <Skeleton className="h-[380px]" />;
        if (data.total === 0) return <BlockMessage message="Nenhum custo neste período." />;
        return (
            <div className="space-y-4">
                <div className="h-[340px] w-full sm:h-[380px]">
                    <ComposedChart responsive style={{ width: "100%", height: "100%" }} data={rows} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartTheme.grid} />
                        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: chartTheme.axis, fontSize: 12 }} interval="preserveStartEnd" minTickGap={12} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: chartTheme.axis, fontSize: 12 }} tickFormatter={(value: number) => formatCompactCurrency(value)} width={72} />
                        <Tooltip
                            cursor={{ fill: chartTheme.gridSubtle }}
                            content={({ active, payload }) => active
                                ? <MonthTooltip row={payload?.[0]?.payload as Row | undefined} data={data} categories={categories} colorFor={colorFor} />
                                : null}
                        />
                        {categories.map((category, i) => (
                            <Bar
                                key={categoryKey(category)}
                                dataKey={categoryKey(category)}
                                name={category.name}
                                stackId="costs"
                                fill={colorFor(category)}
                                radius={i === categories.length - 1 ? [4, 4, 0, 0] : undefined}
                                maxBarSize={48}
                            />
                        ))}
                        {!focused && (
                            <Line type="monotone" dataKey="income" name="Renda" stroke={INCOME_COLOR} strokeWidth={2} strokeDasharray="5 4" dot={false} />
                        )}
                    </ComposedChart>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
                    {categories.map(category => (
                        <span key={categoryKey(category)} className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                            <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: colorFor(category) }} />
                            {category.name}
                        </span>
                    ))}
                    {!focused && (
                        <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                            <span className="h-0.5 w-4 border-t-2 border-dashed" style={{ borderColor: INCOME_COLOR }} /> Renda
                        </span>
                    )}
                </div>
            </div>
        );
    };

    return (
        <AnalyticsCard
            title="Gastos por mês"
            icon={<BarChart3 className="h-5 w-5 text-indigo-500" />}
            subtitle={focused ? `Mostrando apenas "${focused.name}"` : "Cada barra soma os gastos do mês, divididos por categoria."}
            busy={loading && !!data}
            actions={focused && (
                <Button variant="outline" size="sm" className="gap-1.5" onClick={onClearFocus}>
                    <X className="h-3.5 w-3.5" /> Ver todas
                </Button>
            )}
        >
            {renderBody()}
        </AnalyticsCard>
    );
}
