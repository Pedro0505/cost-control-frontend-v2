"use client";

import { Table2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { CategoryPeriodAnalytics } from "@/types/cost-category";
import { formatCurrency, formatMonthShort } from "@/utils/cost-analytics-utils";
import { AnalyticsCard, BlockMessage, Skeleton } from "@/components/cost-analytics/AnalyticsBlock";
import { categoryKey, PeriodCategoryColor } from "./category-colors";

interface Props {
    data: CategoryPeriodAnalytics | null;
    loading: boolean;
    error: string | null;
    onRetry: () => void;
    colorFor: PeriodCategoryColor;
}

const cellValue = (value: number) => (value === 0 ? <span className="text-muted-foreground/60">—</span> : formatCurrency(value));

export function CategoryMonthTable({ data, loading, error, onRetry, colorFor }: Props) {
    const renderBody = () => {
        if (error) return <BlockMessage tone="error" message={error} onRetry={onRetry} />;
        if (!data) return <Skeleton className="h-[240px]" />;
        if (data.total === 0) return <BlockMessage message="Nenhum custo neste período." />;

        return (
            <div className="overflow-x-auto">
                <table className="w-full border-separate border-spacing-0 text-sm tabular-nums">
                    <thead>
                        <tr className="text-xs text-muted-foreground">
                            <th className="sticky left-0 z-10 bg-card px-3 py-2 text-left font-medium">Categoria</th>
                            {data.months.map(month => (
                                <th key={`${month.year}-${month.month}`} className="whitespace-nowrap px-3 py-2 text-right font-medium">
                                    {formatMonthShort(month)}
                                </th>
                            ))}
                            <th className="whitespace-nowrap px-3 py-2 text-right font-semibold text-foreground">Total</th>
                            <th className="whitespace-nowrap px-3 py-2 text-right font-medium">Média/mês</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.categories.map(category => (
                            <tr key={categoryKey(category)} className="hover:bg-muted/40">
                                <td className="sticky left-0 z-10 border-t bg-card px-3 py-2">
                                    <span className="flex items-center gap-2 whitespace-nowrap">
                                        <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: colorFor(category) }} />
                                        <span className={cn("font-medium", category.uncategorized && "italic text-muted-foreground")}>{category.name}</span>
                                    </span>
                                </td>
                                {category.monthly.map((value, index) => (
                                    <td key={index} className="whitespace-nowrap border-t px-3 py-2 text-right">{cellValue(value)}</td>
                                ))}
                                <td className="whitespace-nowrap border-t px-3 py-2 text-right font-semibold">{formatCurrency(category.total)}</td>
                                <td className="whitespace-nowrap border-t px-3 py-2 text-right text-muted-foreground">{formatCurrency(category.averagePerMonth)}</td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot>
                        <tr className="font-semibold">
                            <td className="sticky left-0 z-10 border-t-2 bg-card px-3 py-2">Total do mês</td>
                            {data.months.map(month => (
                                <td key={`${month.year}-${month.month}`} className="whitespace-nowrap border-t-2 px-3 py-2 text-right">{cellValue(month.total)}</td>
                            ))}
                            <td className="whitespace-nowrap border-t-2 px-3 py-2 text-right">{formatCurrency(data.total)}</td>
                            <td className="whitespace-nowrap border-t-2 px-3 py-2 text-right text-muted-foreground">{formatCurrency(data.averagePerMonth)}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        );
    };

    return (
        <AnalyticsCard
            title="Mês a mês"
            icon={<Table2 className="h-5 w-5 text-sky-500" />}
            subtitle="Quanto cada categoria custou em cada mês do período."
            busy={loading && !!data}
        >
            {renderBody()}
        </AnalyticsCard>
    );
}
