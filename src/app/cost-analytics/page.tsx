"use client";

import { useMemo, useState } from "react";
import { CalendarDays, CalendarRange, Info, PieChart } from "lucide-react";
import { Card } from "@/shadcn/ui/card";
import { MonthPicker, PeriodPicker, PeriodPreset } from "@/components/cost-analytics/AnalyticsControls";
import { MonthKpiCards } from "@/components/cost-analytics/MonthKpiCards";
import { CategoryDistribution } from "@/components/cost-analytics/CategoryDistribution";
import { MonthComparison } from "@/components/cost-analytics/MonthComparison";
import { CategoryEvolutionChart } from "@/components/cost-analytics/CategoryEvolutionChart";
import { CategoryHistorySheet } from "@/components/cost-analytics/CategoryHistorySheet";
import { BlockMessage, Skeleton } from "@/components/cost-analytics/AnalyticsBlock";
import {
    useAvailableAnalyticsMonths,
    useCategoryBreakdown,
    useCategoryComparison,
    useCategoryEvolution
} from "@/hooks/use-cost-analytics";
import { AnalyticsPeriod, SelectedCategory, YearMonth } from "@/types/cost-analytics";
import { createCategoryColorResolver, currentYearMonth, pickDefaultMonth, presetPeriod } from "@/utils/cost-analytics-utils";

export default function CostAnalyticsPage() {
    const { months, loading: loadingMonths } = useAvailableAnalyticsMonths();
    const [pickedMonth, setPickedMonth] = useState<YearMonth | null>(null);
    const [base, setBase] = useState<YearMonth | null>(null);
    const [preset, setPreset] = useState<PeriodPreset>(12);
    const [customPeriod, setCustomPeriod] = useState<AnalyticsPeriod | null>(null);
    const [top, setTop] = useState(8);
    const [selectedCategory, setSelectedCategory] = useState<SelectedCategory | null>(null);

    const defaultMonth = useMemo(() => pickDefaultMonth(months), [months]);
    const selectedMonth = pickedMonth ?? defaultMonth;

    const period = useMemo<AnalyticsPeriod | null>(() => {
        if (loadingMonths) return null;
        if (preset === "custom") return customPeriod;
        return presetPeriod(defaultMonth ?? currentYearMonth(), preset);
    }, [loadingMonths, preset, customPeriod, defaultMonth]);

    const breakdown = useCategoryBreakdown(selectedMonth);
    const comparison = useCategoryComparison(selectedMonth, base);
    const evolution = useCategoryEvolution(period, top);

    const colorFor = useMemo(() => createCategoryColorResolver([
        ...(evolution.data?.series.filter(series => !series.others).map(series => series.costDescriptionId) ?? []),
        ...(breakdown.data?.categories.map(item => item.costDescriptionId) ?? []),
        ...(comparison.data?.categories.map(item => item.costDescriptionId) ?? [])
    ]), [evolution.data, breakdown.data, comparison.data]);

    const handleMonthChange = (month: YearMonth) => {
        setPickedMonth(month);
        setBase(null);
    };

    const noMonths = !loadingMonths && months.length === 0;

    return (
        <main className="min-h-screen bg-page">
            <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
                <div className="space-y-1">
                    <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-800 dark:text-slate-100">
                        <PieChart className="h-6 w-6 text-indigo-500" />
                        Análise de Custos
                    </h1>
                    <p className="text-sm text-muted-foreground">Para onde vai o seu dinheiro, por categoria.</p>
                    <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                        <Info className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Valores consideram apenas a sua parte, descontando o que outras pessoas vão te devolver.
                        Por isso podem ser menores que o total pago mostrado no Dashboard.
                    </p>
                </div>

                <Card className="grid gap-6 rounded-2xl border-slate-100 dark:border-border p-4 shadow-sm sm:p-6 md:grid-cols-2">
                    <div className="space-y-2">
                        <p className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            <CalendarDays className="h-4 w-4 text-indigo-500" /> Mês de referência
                        </p>
                        <p className="text-xs text-muted-foreground">Indicadores, distribuição e comparação.</p>
                        {loadingMonths
                            ? <Skeleton className="h-9 w-[250px]" />
                            : <MonthPicker months={months} value={selectedMonth} onChange={handleMonthChange} />}
                    </div>
                    <div className="space-y-2">
                        <p className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            <CalendarRange className="h-4 w-4 text-emerald-500" /> Período
                        </p>
                        <p className="text-xs text-muted-foreground">Evolução e histórico de cada categoria.</p>
                        <PeriodPicker
                            preset={preset}
                            period={period}
                            disabled={loadingMonths}
                            onPresetChange={setPreset}
                            onCustomOpen={() => {
                                setCustomPeriod(period);
                                setPreset("custom");
                            }}
                            onCustomApply={setCustomPeriod}
                        />
                    </div>
                </Card>

                {noMonths ? (
                    <BlockMessage message="Nenhum mês com dados financeiros ainda. Cadastre custos para ver a análise do mês." />
                ) : (
                    <>
                        <MonthKpiCards
                            data={breakdown.data}
                            loading={breakdown.loading || loadingMonths}
                            error={breakdown.error}
                            onRetry={breakdown.retry}
                        />
                        <CategoryDistribution
                            data={breakdown.data}
                            loading={breakdown.loading}
                            error={breakdown.error}
                            onRetry={breakdown.retry}
                            colorFor={colorFor}
                            onSelectCategory={setSelectedCategory}
                        />
                        <MonthComparison
                            data={comparison.data}
                            loading={comparison.loading}
                            error={comparison.error}
                            onRetry={comparison.retry}
                            current={selectedMonth}
                            base={base}
                            baseOptions={months}
                            onBaseChange={setBase}
                            onSelectCategory={setSelectedCategory}
                        />
                    </>
                )}

                <CategoryEvolutionChart
                    data={evolution.data}
                    loading={evolution.loading}
                    error={evolution.error}
                    onRetry={evolution.retry}
                    top={top}
                    onTopChange={setTop}
                    colorFor={colorFor}
                    onSelectCategory={setSelectedCategory}
                />
            </div>

            <CategoryHistorySheet
                category={selectedCategory}
                period={period}
                colorFor={colorFor}
                onClose={() => setSelectedCategory(null)}
            />
        </main>
    );
}
