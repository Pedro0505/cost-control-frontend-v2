"use client";

import { useMemo, useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3, Eye, EyeOff } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shadcn/ui/select";
import { Button } from "@/shadcn/ui/button";
import { cn } from "@/lib/utils";
import { useChartTheme } from "@/hooks/use-chart-theme";
import { CategoryEvolution, CategoryEvolutionSeries, SelectedCategory } from "@/types/cost-analytics";
import {
    CategoryColorResolver,
    formatCompactCurrency,
    formatCurrency,
    formatMonthLong,
    formatMonthShort,
    formatPercent
} from "@/utils/cost-analytics-utils";
import { AnalyticsCard, BlockMessage, Skeleton } from "./AnalyticsBlock";

export const TOP_OPTIONS = [5, 8, 10, 15, 20];
const INCOME_COLOR = "#0ea5e9";

type Mode = "absolute" | "percent";

interface Row {
    index: number;
    label: string;
    totalIncome: number;
    [key: string]: number | string;
}

const seriesKey = (series: CategoryEvolutionSeries) =>
    series.others ? "others" : series.costDescriptionId === null ? "uncategorized" : `c${series.costDescriptionId}`;

interface Props {
    data: CategoryEvolution | null;
    loading: boolean;
    error: string | null;
    onRetry: () => void;
    top: number;
    onTopChange: (top: number) => void;
    colorFor: CategoryColorResolver;
    onSelectCategory: (category: SelectedCategory) => void;
}

function EvolutionTooltip({ row, data, keys, hidden, colorFor }: {
    row?: Row;
    data: CategoryEvolution;
    keys: string[];
    hidden: Set<string>;
    colorFor: CategoryColorResolver;
}) {
    if (!row) return null;
    const month = data.months[row.index];
    const items = data.series
        .map((series, i) => ({ series, key: keys[i], value: series.values[row.index] ?? 0 }))
        .filter(item => item.value > 0 && !hidden.has(item.key))
        .sort((a, b) => b.value - a.value);

    return (
        <div className="min-w-[230px] max-w-[300px] rounded-xl border border-slate-100 dark:border-border bg-card p-3 text-xs shadow-lg">
            <p className="mb-2 border-b border-slate-100 dark:border-border pb-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                {formatMonthLong(month)}
            </p>
            <div className="space-y-1.5">
                {items.length === 0 && <p className="text-muted-foreground">Sem custos</p>}
                {items.map(({ series, key, value }) => (
                    <div key={key} className="flex items-center justify-between gap-3">
                        <span className="flex min-w-0 items-center gap-2">
                            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: colorFor(series.costDescriptionId, series.others) }} />
                            <span className="truncate text-slate-600 dark:text-slate-300">{series.name}</span>
                        </span>
                        <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-50">{formatCurrency(value)}</span>
                    </div>
                ))}
            </div>
            <div className="mt-2 space-y-1 border-t border-slate-100 dark:border-border pt-2 tabular-nums">
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Total de custos</span><span className="font-semibold">{formatCurrency(month.totalCost)}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Renda</span><span className="font-semibold" style={{ color: INCOME_COLOR }}>{formatCurrency(month.totalIncome)}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Comprometimento</span><span className="font-semibold">{formatPercent(month.incomeCommitmentPercentage)}</span></div>
            </div>
        </div>
    );
}

export function CategoryEvolutionChart({ data, loading, error, onRetry, top, onTopChange, colorFor, onSelectCategory }: Props) {
    const chartTheme = useChartTheme();
    const [hidden, setHidden] = useState<Set<string>>(new Set());
    const [mode, setMode] = useState<Mode>("absolute");

    const keys = useMemo(() => data?.series.map(series => seriesKey(series)) ?? [], [data]);

    const rows = useMemo<Row[]>(() => {
        if (!data) return [];
        return data.months.map((month, index) => {
            const row: Row = { index, label: formatMonthShort(month), totalIncome: month.totalIncome };
            data.series.forEach((series, i) => {
                row[keys[i]] = series.values[index] ?? 0;
            });
            return row;
        });
    }, [data, keys]);

    const isEmpty = !!data && data.series.every(series => series.total === 0);

    const toggle = (key: string) => {
        setHidden(prev => {
            const next = new Set(prev);
            if (next.has(key)) next.delete(key); else next.add(key);
            return next;
        });
    };

    const actions = (
        <>
            <div className="flex rounded-lg border border-slate-200 dark:border-border p-0.5" role="group" aria-label="Modo do gráfico">
                {(["absolute", "percent"] as Mode[]).map(option => (
                    <button
                        key={option}
                        type="button"
                        aria-pressed={mode === option}
                        onClick={() => setMode(option)}
                        className={cn(
                            "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                            mode === option ? "bg-slate-800 text-white dark:bg-primary dark:text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                        )}
                    >
                        {option === "absolute" ? "R$" : "100%"}
                    </button>
                ))}
            </div>
            <Select value={String(top)} onValueChange={(value) => onTopChange(Number(value))}>
                <SelectTrigger className="h-9 w-[110px] bg-card" aria-label="Quantidade de categorias">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    {TOP_OPTIONS.map(option => <SelectItem key={option} value={String(option)}>Top {option}</SelectItem>)}
                </SelectContent>
            </Select>
        </>
    );

    const renderBody = () => {
        if (error) return <BlockMessage tone="error" message={error} onRetry={onRetry} />;
        if (!data) return <Skeleton className="h-[400px]" />;
        if (isEmpty) return <BlockMessage message="Nenhum custo neste período." />;

        const percent = mode === "percent";

        return (
            <div className="space-y-4">
                <div className="h-[340px] w-full sm:h-[400px]">
                    <ComposedChart responsive style={{ width: "100%", height: "100%" }} data={rows} stackOffset={percent ? "expand" : "none"} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartTheme.grid} />
                        <XAxis
                            dataKey="label"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: chartTheme.axis, fontSize: 12 }}
                            interval="preserveStartEnd"
                            minTickGap={12}
                        />
                        <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: chartTheme.axis, fontSize: 12 }}
                            width={percent ? 44 : 72}
                            tickFormatter={(value: number) => percent ? `${Math.round(value * 100)}%` : formatCompactCurrency(value)}
                        />
                        <Tooltip
                            cursor={{ fill: chartTheme.isDark ? "rgba(148,163,184,0.08)" : "rgba(148,163,184,0.15)" }}
                            content={({ active, payload }) => active ? (
                                <EvolutionTooltip
                                    row={payload?.[0]?.payload as Row | undefined}
                                    data={data}
                                    keys={keys}
                                    hidden={hidden}
                                    colorFor={colorFor}
                                />
                            ) : null}
                        />
                        {data.series.map((series, i) => {
                            const clickable = !series.others && series.costDescriptionId !== null;
                            return (
                                <Bar
                                    key={keys[i]}
                                    dataKey={keys[i]}
                                    name={series.name}
                                    stackId="costs"
                                    fill={colorFor(series.costDescriptionId, series.others)}
                                    hide={hidden.has(keys[i])}
                                    maxBarSize={48}
                                    isAnimationActive={false}
                                    cursor={clickable ? "pointer" : undefined}
                                    onClick={clickable
                                        ? () => onSelectCategory({ costDescriptionId: series.costDescriptionId!, name: series.name })
                                        : undefined}
                                />
                            );
                        })}
                        {!percent && (
                            <Line
                                type="linear"
                                dataKey="totalIncome"
                                name="Renda"
                                stroke={INCOME_COLOR}
                                strokeWidth={2.5}
                                dot={{ r: 3, fill: chartTheme.dotFill, stroke: INCOME_COLOR, strokeWidth: 2 }}
                                activeDot={{ r: 5 }}
                                hide={hidden.has("income")}
                                isAnimationActive={false}
                            />
                        )}
                    </ComposedChart>
                </div>

                <div className="flex flex-wrap gap-2" aria-label="Legenda: clique para mostrar ou ocultar">
                    {data.series.map((series, i) => {
                        const isHidden = hidden.has(keys[i]);
                        return (
                            <button
                                key={keys[i]}
                                type="button"
                                aria-pressed={!isHidden}
                                onClick={() => toggle(keys[i])}
                                className={cn(
                                    "flex max-w-full items-center gap-1.5 rounded-full border border-slate-200 dark:border-border px-2.5 py-1 text-xs transition-opacity",
                                    isHidden ? "opacity-40" : "hover:bg-slate-50 dark:hover:bg-muted/50"
                                )}
                            >
                                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: colorFor(series.costDescriptionId, series.others) }} />
                                <span className={cn("truncate", isHidden && "line-through")}>{series.name}</span>
                            </button>
                        );
                    })}
                    {!percent && (
                        <button
                            type="button"
                            aria-pressed={!hidden.has("income")}
                            onClick={() => toggle("income")}
                            className={cn(
                                "flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-border px-2.5 py-1 text-xs transition-opacity",
                                hidden.has("income") ? "opacity-40" : "hover:bg-slate-50 dark:hover:bg-muted/50"
                            )}
                        >
                            <span className="h-0.5 w-3.5 rounded" style={{ backgroundColor: INCOME_COLOR }} />
                            <span className={cn(hidden.has("income") && "line-through")}>Renda</span>
                        </button>
                    )}
                    {hidden.size > 0 && (
                        <Button variant="ghost" size="sm" className="h-7 gap-1.5 px-2 text-xs" onClick={() => setHidden(new Set())}>
                            <Eye className="h-3.5 w-3.5" /> Mostrar todas
                        </Button>
                    )}
                    {hidden.size === 0 && data.series.length > 1 && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 gap-1.5 px-2 text-xs"
                            onClick={() => setHidden(new Set(keys))}
                        >
                            <EyeOff className="h-3.5 w-3.5" /> Ocultar categorias
                        </Button>
                    )}
                </div>
            </div>
        );
    };

    return (
        <AnalyticsCard
            title="Evolução por Categoria"
            icon={<BarChart3 className="h-5 w-5 text-emerald-500" />}
            subtitle={data && data.months.length > 0
                ? `${formatMonthShort(data.months[0])} a ${formatMonthShort(data.months[data.months.length - 1])} · custos empilhados e renda do mês`
                : undefined}
            actions={actions}
            busy={loading && !!data}
        >
            {renderBody()}
        </AnalyticsCard>
    );
}
