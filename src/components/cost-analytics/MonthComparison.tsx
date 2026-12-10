"use client";

import { ArrowLeftRight } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shadcn/ui/select";
import { cn } from "@/lib/utils";
import { CategoryComparison, CategoryComparisonItem, SelectedCategory, YearMonth } from "@/types/cost-analytics";
import {
    formatCurrency,
    formatMonthShort,
    formatSignedCurrency,
    formatSignedPercent,
    sameMonth
} from "@/utils/cost-analytics-utils";
import { AnalyticsCard, BlockMessage, Skeleton } from "./AnalyticsBlock";

const DEFAULT_BASE = "previous";

const STATUS_BADGES: Partial<Record<CategoryComparisonItem["status"], { label: string; className: string }>> = {
    NEW: { label: "nova", className: "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300" },
    REMOVED: { label: "não teve este mês", className: "bg-slate-100 text-slate-600 dark:bg-muted dark:text-slate-300" }
};

const diffTone = (value: number) =>
    value > 0 ? "text-red-600 dark:text-red-400" : value < 0 ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground";

interface Props {
    data: CategoryComparison | null;
    loading: boolean;
    error: string | null;
    onRetry: () => void;
    current: YearMonth | null;
    base: YearMonth | null;
    baseOptions: YearMonth[];
    onBaseChange: (base: YearMonth | null) => void;
    onSelectCategory: (category: SelectedCategory) => void;
}

function DivergingRow({ item, maxAbs, onSelect }: { item: CategoryComparisonItem; maxAbs: number; onSelect?: () => void }) {
    const width = maxAbs > 0 ? (Math.abs(item.difference) / maxAbs) * 50 : 0;
    const badge = STATUS_BADGES[item.status];
    const positive = item.difference > 0;

    const name = (
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <span className="break-words text-sm font-medium text-slate-800 dark:text-slate-100">{item.name}</span>
            {badge && (
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide", badge.className)}>
                    {badge.label}
                </span>
            )}
        </span>
    );

    return (
        <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 py-2 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_9.5rem]">
            {onSelect ? (
                <button type="button" onClick={onSelect} className="min-w-0 text-left hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded">
                    {name}
                </button>
            ) : name}

            <div className="relative col-span-2 row-start-2 h-5 sm:col-span-1 sm:row-start-auto" aria-hidden="true">
                <div className="absolute inset-y-0 left-1/2 w-px bg-slate-300 dark:bg-slate-600" />
                {width > 0 && (
                    <div
                        className={cn("absolute inset-y-0.5 rounded", positive ? "bg-red-500/80" : "bg-emerald-500/80")}
                        style={positive ? { left: "50%", width: `${width}%` } : { right: "50%", width: `${width}%` }}
                    />
                )}
            </div>

            <div className="text-right tabular-nums">
                <div className={cn("text-sm font-semibold", diffTone(item.difference))}>{formatSignedCurrency(item.difference)}</div>
                <div className="text-xs text-muted-foreground">
                    {formatSignedPercent(item.variationPercentage)} · {formatCurrency(item.currentTotal)}
                </div>
            </div>
        </li>
    );
}

export function MonthComparison({ data, loading, error, onRetry, current, base, baseOptions, onBaseChange, onSelectCategory }: Props) {
    const maxAbs = data ? Math.max(0, ...data.categories.map(item => Math.abs(item.difference))) : 0;
    const options = current ? baseOptions.filter(option => !sameMonth(option, current)) : baseOptions;

    const baseSelect = (
        <Select
            value={base ? `${base.year}-${base.month}` : DEFAULT_BASE}
            onValueChange={(value) => {
                if (value === DEFAULT_BASE) return onBaseChange(null);
                const [year, month] = value.split("-").map(Number);
                onBaseChange({ year, month });
            }}
        >
            <SelectTrigger className="h-9 w-[180px] bg-card" aria-label="Mês base da comparação">
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                <SelectItem value={DEFAULT_BASE}>Mês anterior</SelectItem>
                {options.map(option => (
                    <SelectItem key={`${option.year}-${option.month}`} value={`${option.year}-${option.month}`}>
                        Base: {formatMonthShort(option)}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );

    const subtitle = data ? (
        <span className="flex flex-wrap items-baseline gap-x-2 tabular-nums">
            <span className="font-semibold text-slate-700 dark:text-slate-200">{formatCurrency(data.current.totalCost)}</span>
            <span>em {formatMonthShort(data.current)} vs. {formatCurrency(data.base.totalCost)} em {formatMonthShort(data.base)}</span>
            <span className={cn("font-semibold", diffTone(data.difference))}>
                {formatSignedCurrency(data.difference)} ({formatSignedPercent(data.variationPercentage)})
            </span>
        </span>
    ) : undefined;

    const renderBody = () => {
        if (error) return <BlockMessage tone="error" message={error} onRetry={onRetry} />;
        if (!data) return <div className="space-y-3">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-10" />)}</div>;
        if (data.categories.length === 0) return <BlockMessage message="Nenhum custo neste mês nem no mês base." />;

        return (
            <>
                <div className="mb-2 hidden grid-cols-[minmax(0,12rem)_minmax(0,1fr)_9.5rem] gap-3 text-xs text-muted-foreground sm:grid">
                    <span />
                    <span className="flex justify-between">
                        <span className="text-emerald-600 dark:text-emerald-400">← gastou menos</span>
                        <span className="text-red-600 dark:text-red-400">gastou mais →</span>
                    </span>
                    <span className="text-right">diferença</span>
                </div>
                <ul className="max-h-[480px] divide-y divide-slate-100 overflow-y-auto pr-1 dark:divide-border">
                    {data.categories.map(item => (
                        <DivergingRow
                            key={item.costDescriptionId ?? "uncategorized"}
                            item={item}
                            maxAbs={maxAbs}
                            onSelect={item.costDescriptionId !== null
                                ? () => onSelectCategory({ costDescriptionId: item.costDescriptionId!, name: item.name })
                                : undefined}
                        />
                    ))}
                </ul>
            </>
        );
    };

    return (
        <AnalyticsCard
            title="O que mudou vs. mês base"
            icon={<ArrowLeftRight className="h-5 w-5 text-amber-500" />}
            subtitle={subtitle}
            actions={current ? baseSelect : undefined}
            busy={loading && !!data}
        >
            {renderBody()}
        </AnalyticsCard>
    );
}
