"use client";

import { useCallback, useState } from "react";
import { CircleDollarSign } from "lucide-react";
import { MonthYearFilter } from "@/components/filters/MonthYearFilter";
import { ReceivablesView } from "@/components/receivables/ReceivablesView";
import { CostSharePersonManagerDialog } from "@/components/costs/CostSharePersonManagerDialog";

export default function ReceivablesPage() {
    const [year, setYear] = useState<number>();
    const [month, setMonth] = useState<number>();

    const handleApply = useCallback((y: number, m: number) => {
        setYear(y);
        setMonth(m);
    }, []);

    const handleClear = useCallback(() => {
        setYear(undefined);
        setMonth(undefined);
    }, []);

    return (
        <main className="min-h-screen bg-page">
            <section className="w-full border-b border-gray-200 dark:border-border">
                <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                        <div className="space-y-1">
                            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                                <CircleDollarSign className="w-6 h-6 text-amber-500" /> A Receber
                            </h1>
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                Quanto cada pessoa te deve dos gastos divididos no mês. Registre cada devolução, mesmo que seja só uma parte.
                            </p>
                        </div>
                        <CostSharePersonManagerDialog />
                    </div>
                    <div className="bg-card rounded-xl shadow-sm border px-6 py-5">
                        <MonthYearFilter applied={year && month ? { year, month } : undefined} onApply={handleApply} onClear={handleClear} />
                    </div>
                </div>
            </section>

            <div className="max-w-7xl mx-auto px-6 py-8">
                {year && month ? (
                    <ReceivablesView year={year} month={month} />
                ) : (
                    <p className="py-12 text-center text-gray-400 font-medium">
                        Selecione um período para visualizar os valores a receber.
                    </p>
                )}
            </div>
        </main>
    );
}
