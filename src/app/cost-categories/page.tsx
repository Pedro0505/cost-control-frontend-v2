"use client";

import { useMemo, useState } from "react";
import { FolderTree, Info } from "lucide-react";
import { Card } from "@/shadcn/ui/card";
import { MonthRangePicker } from "@/components/cost-categories/MonthRangePicker";
import { PeriodKpiCards } from "@/components/cost-categories/PeriodKpiCards";
import { CategoryMonthlyChart } from "@/components/cost-categories/CategoryMonthlyChart";
import { CategoryRanking } from "@/components/cost-categories/CategoryRanking";
import { CategoryMonthTable } from "@/components/cost-categories/CategoryMonthTable";
import { createPeriodCategoryColors } from "@/components/cost-categories/category-colors";
import { CostCategoryManagerDialog } from "@/components/costs/CostCategoryManagerDialog";
import { BlockMessage } from "@/components/cost-analytics/AnalyticsBlock";
import { useAvailableAnalyticsMonths } from "@/hooks/use-cost-analytics";
import { useCategoryPeriodAnalytics } from "@/hooks/use-category-period-analytics";
import { useCostCategories } from "@/hooks/use-cost-categories";
import { AnalyticsPeriod } from "@/types/cost-analytics";
import { PeriodCategory } from "@/types/cost-category";
import { currentYearMonth } from "@/utils/cost-analytics-utils";
import { categoryKey } from "@/components/cost-categories/category-colors";

const defaultPeriod = (): AnalyticsPeriod => {
    const { year } = currentYearMonth();
    return { start: { year, month: 1 }, end: { year, month: 12 } };
};

export default function CostCategoriesPage() {
    const { months, loading: loadingMonths } = useAvailableAnalyticsMonths();
    const { items: categories } = useCostCategories();
    const [period, setPeriod] = useState<AnalyticsPeriod>(defaultPeriod);
    const [focusedKey, setFocusedKey] = useState<string | null>(null);
    const analytics = useCategoryPeriodAnalytics(period);

    const colorFor = useMemo(
        () => createPeriodCategoryColors([...categories.map(c => c.id), ...(analytics.data?.categories.map(c => c.id) ?? [])]),
        [categories, analytics.data]
    );

    const focused = useMemo<PeriodCategory | null>(
        () => analytics.data?.categories.find(c => categoryKey(c) === focusedKey) ?? null,
        [analytics.data, focusedKey]
    );

    const handlePeriodChange = (next: AnalyticsPeriod) => {
        setPeriod(next);
        setFocusedKey(null);
    };

    const noCategories = categories.length === 0;

    return (
        <main className="min-h-screen bg-page">
            <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-800 dark:text-slate-100">
                            <FolderTree className="h-6 w-6 text-indigo-500" />
                            Gastos por Categoria
                        </h1>
                        <p className="text-sm text-muted-foreground">Escolha qualquer período no calendário e veja quanto foi para cada categoria.</p>
                        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                            <Info className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            Valores consideram apenas a sua parte, descontando o que outras pessoas vão te devolver.
                        </p>
                    </div>
                    <CostCategoryManagerDialog />
                </div>

                <Card className="flex flex-col gap-3 rounded-2xl border-slate-100 dark:border-border p-4 shadow-sm sm:flex-row sm:items-center sm:p-6">
                    <div className="space-y-0.5 sm:mr-4">
                        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Período</p>
                        <p className="text-xs text-muted-foreground">Do mês inicial ao mês final, inclusive.</p>
                    </div>
                    <MonthRangePicker value={period} onChange={handlePeriodChange} availableMonths={months} disabled={loadingMonths} />
                </Card>

                {noCategories && analytics.data && analytics.data.total > 0 && (
                    <BlockMessage message="Você ainda não tem categorias. Crie em “Gerenciar Categorias” ou ao adicionar um gasto." />
                )}

                <PeriodKpiCards data={analytics.data} loading={analytics.loading} />

                <CategoryRanking
                    data={analytics.data}
                    loading={analytics.loading}
                    error={analytics.error}
                    onRetry={analytics.retry}
                    colorFor={colorFor}
                    focused={focused}
                    onFocus={(category) => setFocusedKey(category ? categoryKey(category) : null)}
                />

                <CategoryMonthlyChart
                    data={analytics.data}
                    loading={analytics.loading}
                    error={analytics.error}
                    onRetry={analytics.retry}
                    colorFor={colorFor}
                    focused={focused}
                    onClearFocus={() => setFocusedKey(null)}
                />

                <CategoryMonthTable
                    data={analytics.data}
                    loading={analytics.loading}
                    error={analytics.error}
                    onRetry={analytics.retry}
                    colorFor={colorFor}
                />
            </div>
        </main>
    );
}
