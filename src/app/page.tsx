"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarClock, Receipt } from "lucide-react";
import { cn } from "@/lib/utils";
import { SummarySection } from "@/components/summary/SummarySection";
import { MonthYearFilter } from "@/components/filters/MonthYearFilter";
import { CreateCostSection } from "@/components/costs/CreateCostSection";
import { CostTableSection } from "@/components/costs/CostTableSection";
import { PaymentViewSection } from "@/components/costs/PaymentViewSection";
import { ManagementSection } from "@/components/management/ManagementSection";
import { MoneySummary } from "@/types/money-summary";
import { useDataInvalidation } from "@/lib/data-invalidation";

type CostView = "expense" | "payment";

const VIEW_KEY = "cost-view";

const VIEWS: { value: CostView; label: string; icon: typeof Receipt }[] = [
    { value: "expense", label: "Mês do gasto", icon: Receipt },
    { value: "payment", label: "Mês do pagamento", icon: CalendarClock },
];

export default function Home() {
    const [year, setYear] = useState<number>();
    const [month, setMonth] = useState<number>();
    const [summaryOverride, setSummaryOverride] = useState<MoneySummary | undefined>();
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    const [view, setView] = useState<CostView>("expense");

    useEffect(() => {
        try {
            if (localStorage.getItem(VIEW_KEY) === "payment") setView("payment");
        } catch {}
    }, []);

    const changeView = (next: CostView) => {
        setView(next);
        try {
            localStorage.setItem(VIEW_KEY, next);
        } catch {}
    };

    useDataInvalidation("financial-balance", () => setSummaryOverride(undefined));

    const handleApply = useCallback((y: number, m: number) => {
        setYear(y);
        setMonth(m);
        setSummaryOverride(undefined);
    }, []);

    const handleClear = useCallback(() => {
        setYear(undefined);
        setMonth(undefined);
        setSummaryOverride(undefined);
    }, []);

    function handleCostCreated(newSummary: MoneySummary) {
        setSummaryOverride(newSummary);
        setRefreshTrigger(prev => prev + 1);
    }

    return (
        <main className="min-h-screen bg-page">
            <section className="w-full border-b border-gray-200 dark:border-border">
                <div className="max-w-7xl mx-auto px-6 py-8">
                    <div className="bg-card rounded-xl shadow-sm border px-6 py-5">
                        <MonthYearFilter applied={year && month ? { year, month } : undefined} onApply={handleApply} onClear={handleClear} />
                    </div>
                </div>
            </section>

            {year && month ? (
                <div className="space-y-0">
                    <div className="max-w-7xl mx-auto px-6 pt-6">
                        <div className="inline-flex rounded-lg border bg-card p-1 shadow-sm" role="radiogroup" aria-label="Visão dos gastos">
                            {VIEWS.map(({ value, label, icon: Icon }) => (
                                <button
                                    key={value}
                                    type="button"
                                    role="radio"
                                    aria-checked={view === value}
                                    onClick={() => changeView(value)}
                                    className={cn(
                                        "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                                        view === value ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                                    )}
                                >
                                    <Icon className="h-4 w-4" />
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {view === "expense" ? (
                        <SummarySection
                            year={year}
                            month={month}
                            overrideSummary={summaryOverride}
                        />
                    ) : (
                        <PaymentViewSection
                            key={`${year}-${month}-${refreshTrigger}`}
                            year={year}
                            month={month}
                        />
                    )}

                    <CreateCostSection
                        year={year}
                        month={month}
                        onSummaryUpdate={handleCostCreated}
                    />

                    {view === "expense" && (
                        <CostTableSection
                            key={`${year}-${month}-${refreshTrigger}`}
                            year={year}
                            month={month}
                            onSummaryUpdate={setSummaryOverride}
                        />
                    )}
                </div>
            ) : (
                <div className="max-w-7xl mx-auto px-6 py-20 text-center">
                    <p className="text-gray-400 font-medium">
                        Selecione um período para visualizar os dados financeiros.
                    </p>
                </div>
            )}

            <div className="mt-6">
                <ManagementSection />
            </div>
        </main>
    );
}