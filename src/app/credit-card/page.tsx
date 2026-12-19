"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { InvoiceUploadCard } from "@/components/credit-card/InvoiceUploadCard";
import { ExpenseTable } from "@/components/credit-card/ExpenseTable";
import { EvolutionLineChart } from "@/components/credit-card/EvolutionLineChart";
import { TotalInvoiceChart } from "@/components/credit-card/TotalInvoiceChart";
import { CategoryPieChart } from "@/components/credit-card/CategoryPieChart";
import { InstallmentPieChart } from "@/components/credit-card/InstallmentPieChart";
import { InvoiceFilter } from "@/components/credit-card/InvoiceFilter";
import { NoRulesBanner } from "@/components/description-mappings/NoRulesBanner";
import { ReprocessRulesBanner } from "@/components/description-mappings/ReprocessRulesBanner";
import { CATEGORIZATION_RULES_ROUTE } from "@/components/description-mappings/routes";
import Link from "next/link";

import { useCreditCardExpenses, useAvailableMonths } from "@/hooks/use-credit-card";
import { useReprocessDescriptions } from "@/hooks/use-reprocess-descriptions";
import { useEvolutionGraph } from "@/hooks/use-evolution-graph";
import { useInvoiceGraph } from "@/hooks/use-invoice-graph";
import { useCategoryPercentage } from "@/hooks/use-category-percentage";
import { useInstallmentPercentage } from "@/hooks/use-installment-percentage";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shadcn/ui/select";
import { Button } from "@/shadcn/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shadcn/ui/card";
import { ChevronLeft, ChevronRight, FileText, Loader2, Filter, RefreshCw, TrendingUp, BarChart3, ListOrdered } from "lucide-react";

export default function CreditCardPage() {
    const { availableData, refreshAvailable } = useAvailableMonths();
    const { expenses, fetchExpenses, loading } = useCreditCardExpenses();
    const { data: evolutionData, categories: evolutionCategories, loading: loadingEvolution, refetch: refetchEvolution } = useEvolutionGraph();
    const { data: invoiceData, loading: loadingInvoice, refetch: refetchInvoice } = useInvoiceGraph();
    const { percentageData, loadingPercentage, fetchPercentage, resetPercentage } = useCategoryPercentage();
    const { installmentData, loadingInstallment, fetchInstallment, resetInstallment } = useInstallmentPercentage();

    const [filterYear, setFilterYear] = useState<string>("");
    const [filterMonth, setFilterMonth] = useState<string>("");
    const [hasFiltered, setHasFiltered] = useState(false);
    const hasAutoSelected = useRef(false);

    const orderedPeriods = useMemo(
        () =>
            availableData
                .flatMap(y => (y.availableMonth ?? []).map(m => ({ year: y.availableYear, month: m.value })))
                .sort((a, b) => a.year - b.year || a.month - b.month),
        [availableData]
    );

    const applyPeriod = useCallback(async (year: number, month: number) => {
        await Promise.all([
            fetchExpenses(year, month),
            fetchPercentage(year, month),
            fetchInstallment(year, month)
        ]);
        setHasFiltered(true);
    }, [fetchExpenses, fetchPercentage, fetchInstallment]);

    const handleFilterTable = async () => {
        if (filterYear && filterMonth) {
            await applyPeriod(parseInt(filterYear), parseInt(filterMonth));
        }
    };

    const handleRefreshAll = () => {
        refreshAvailable();
        if (hasFiltered) {
            handleFilterTable();
        } else {
            resetPercentage();
            resetInstallment();
        }
        refetchEvolution();
        refetchInvoice();
    };

    const handleYearChange = (value: string) => {
        const yearPeriods = orderedPeriods.filter(p => p.year.toString() === value);
        setFilterYear(value);
        setFilterMonth(yearPeriods[0]?.month.toString() ?? "");
    };

    const handleMonthChange = (value: string) => {
        setFilterMonth(value);
    };

    const { reprocess, isReprocessing } = useReprocessDescriptions(handleRefreshAll);

    const currentYearMonths = availableData.find(d => d.availableYear.toString() === filterYear)?.availableMonth || [];

    const currentIndex = orderedPeriods.findIndex(p => p.year.toString() === filterYear && p.month.toString() === filterMonth);
    const prevPeriod = currentIndex > 0 ? orderedPeriods[currentIndex - 1] : undefined;
    const nextPeriod = currentIndex >= 0 ? orderedPeriods[currentIndex + 1] : undefined;
    const isNavigationBusy = loading || loadingPercentage || loadingInstallment || isReprocessing;

    const goTo = async (period?: { year: number; month: number }) => {
        if (!period) return;
        setFilterYear(period.year.toString());
        setFilterMonth(period.month.toString());
        await applyPeriod(period.year, period.month);
    };

    useEffect(() => {
        const latestPeriod = orderedPeriods[orderedPeriods.length - 1];
        if (hasAutoSelected.current || !latestPeriod) return;

        hasAutoSelected.current = true;

        const openLatestInvoice = async () => {
            setFilterYear(latestPeriod.year.toString());
            setFilterMonth(latestPeriod.month.toString());
            try {
                await applyPeriod(latestPeriod.year, latestPeriod.month);
            } catch (error) {
                console.error("Erro ao carregar a última fatura", error);
            }
        };

        openLatestInvoice();
    }, [orderedPeriods, applyPeriod]);

    return (
        <div className="min-h-screen bg-slate-50/50 dark:bg-transparent p-6 md:p-12">
            <div className="max-w-5xl mx-auto space-y-10">
                <NoRulesBanner />
                <ReprocessRulesBanner onReprocessed={handleRefreshAll} />


                <Card className="bg-card shadow-sm border-slate-100 dark:border-border rounded-2xl overflow-hidden">
                    <CardHeader className="border-b border-slate-50 dark:border-border pb-4">
                        <CardTitle className="flex items-center gap-2 text-lg font-bold text-slate-800 dark:text-slate-100">
                            <BarChart3 className="w-5 h-5 text-blue-500" />
                            Progressão Total das Faturas
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <InvoiceFilter
                            onFilter={(params) => refetchInvoice(params)}
                            onClear={() => refetchInvoice()}
                            loading={loadingInvoice}
                        />
                        <TotalInvoiceChart
                            data={invoiceData}
                            loading={loadingInvoice}
                        />
                    </CardContent>
                </Card>

                <Card className="bg-card shadow-sm border-slate-100 dark:border-border rounded-2xl overflow-hidden">
                    <CardHeader className="border-b border-slate-50 dark:border-border pb-4">
                        <CardTitle className="flex items-center gap-2 text-lg font-bold text-slate-800 dark:text-slate-100">
                            <TrendingUp className="w-5 h-5 text-emerald-500" />
                            Evolução por Categoria de Gasto
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <EvolutionLineChart
                            data={evolutionData}
                            categories={evolutionCategories}
                            loading={loadingEvolution}
                        />
                    </CardContent>
                </Card>

                <InvoiceUploadCard onSuccess={handleRefreshAll} />

                <div className="space-y-6">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                            <Filter className="w-5 h-5 text-indigo-500" /> Gastos Detalhados
                        </h2>

                        <div className="flex flex-wrap items-center gap-3">
                            <Button
                                variant="outline"
                                asChild
                                className="h-10 border-slate-200 dark:border-border text-slate-600 dark:text-slate-300 gap-2 px-4 shadow-sm"
                            >
                                <Link href={CATEGORIZATION_RULES_ROUTE}>
                                    <ListOrdered className="w-4 h-4" /> Regras
                                </Link>
                            </Button>

                            <Button
                                variant="outline"
                                onClick={reprocess}
                                disabled={isReprocessing || loading}
                                className="h-10 border-slate-200 dark:border-border text-slate-600 dark:text-slate-300 gap-2 px-4 shadow-sm"
                            >
                                <RefreshCw className={`w-4 h-4 ${isReprocessing ? 'animate-spin' : ''}`} />
                                {isReprocessing ? "Processando..." : "Reprocessar"}
                            </Button>

                            <div className="h-6 w-[1px] bg-slate-200 dark:bg-border mx-1" />

                            <Button
                                variant="outline"
                                size="icon"
                                className="h-10 w-10 bg-card"
                                disabled={isNavigationBusy || !prevPeriod}
                                onClick={() => goTo(prevPeriod)}
                                aria-label="Mês anterior"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>

                            <Select
                                value={filterYear || ""}
                                onValueChange={handleYearChange}
                                disabled={loading || isReprocessing}
                            >
                                <SelectTrigger className="w-28 h-10 bg-card">
                                    <SelectValue placeholder="Ano" />
                                </SelectTrigger>
                                <SelectContent>
                                    {availableData.map(d => (
                                        <SelectItem key={d.availableYear} value={d.availableYear.toString()}>
                                            {d.availableYear}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            <Select
                                value={filterMonth || ""}
                                onValueChange={handleMonthChange}
                                disabled={loading || isReprocessing || !filterYear}
                            >
                                <SelectTrigger className="w-36 h-10 bg-card">
                                    <SelectValue placeholder="Mês" />
                                </SelectTrigger>
                                <SelectContent>
                                    {currentYearMonths.map(m => (
                                        <SelectItem key={m.value} value={m.value.toString()}>
                                            {m.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            <Button
                                onClick={handleFilterTable}
                                disabled={loading || isReprocessing || !filterYear || !filterMonth}
                                className="bg-slate-800 dark:bg-primary hover:bg-slate-900 dark:hover:bg-primary/90 h-10 px-6 rounded-lg"
                            >
                                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Filtrar"}
                            </Button>

                            <Button
                                variant="outline"
                                size="icon"
                                className="h-10 w-10 bg-card"
                                disabled={isNavigationBusy || !nextPeriod}
                                onClick={() => goTo(nextPeriod)}
                                aria-label="Próximo mês"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>

                    {hasFiltered && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <CategoryPieChart
                                data={percentageData}
                                loading={loadingPercentage}
                            />
                            <InstallmentPieChart
                                data={installmentData}
                                loading={loadingInstallment}
                            />
                        </div>
                    )}

                    {loading && expenses.length === 0 ? (
                        <div className="py-20 flex flex-col items-center gap-4 bg-card/50 rounded-3xl border border-dashed border-slate-200 dark:border-border">
                            <Loader2 className="w-10 h-10 text-slate-400 animate-spin" />
                            <p className="text-slate-400 font-medium text-center">Carregando dados...</p>
                        </div>
                    ) : hasFiltered && expenses.length > 0 ? (
                        <div aria-busy={loading} className={`transition-opacity ${loading ? "opacity-60 pointer-events-none" : ""}`}>
                            <ExpenseTable expenses={expenses} />
                        </div>
                    ) : (
                        <div className="py-20 flex flex-col items-center gap-4 bg-card/50 rounded-3xl border border-dashed border-slate-200 dark:border-border">
                            <FileText className="w-12 h-12 text-slate-200 dark:text-slate-700" />
                            <p className="text-slate-400 font-medium text-center">
                                {hasFiltered ? "Nenhum dado encontrado para o período." : "Selecione o período para visualizar os gastos."}
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
