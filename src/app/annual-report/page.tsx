"use client";

import { ReactNode, useState } from "react";
import { BarChart3, CalendarRange, FolderTree, Info, Receipt, Wallet } from "lucide-react";
import { AnalyticsCard, BlockMessage, Skeleton } from "@/components/cost-analytics/AnalyticsBlock";
import { AnnualMonthsChart } from "@/components/annual-report/AnnualMonthsChart";
import { useAnnualReport } from "@/hooks/use-annual-report";
import { useAvailableAnalyticsMonths } from "@/hooks/use-cost-analytics";
import { AnnualReport } from "@/types/annual-report";
import { incomeSourceLabel, reportYears, savingsMessage } from "@/utils/annual-report-utils";
import { formatCurrency, formatMonthLong, formatPercent, monthName, ratio } from "@/utils/cost-analytics-utils";
import { cn } from "@/lib/utils";

export default function AnnualReportPage() {
    const currentYear = new Date().getFullYear();
    const [year, setYear] = useState(currentYear);
    const { months } = useAvailableAnalyticsMonths();
    const { report, loading, failed, retry } = useAnnualReport(year);

    return (
        <main className="min-h-screen bg-page">
            <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-800 dark:text-slate-100">
                            <CalendarRange className="h-6 w-6 text-indigo-500" /> Relatório do Ano
                        </h1>
                        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                            <Info className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            Os gastos consideram apenas a sua parte, descontando o que é de outras pessoas.
                        </p>
                    </div>
                    <label className="flex items-center gap-2 text-sm text-muted-foreground">
                        Ano
                        <select
                            value={year}
                            onChange={event => setYear(Number(event.target.value))}
                            className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        >
                            {reportYears(months, currentYear).map(option => <option key={option} value={option}>{option}</option>)}
                        </select>
                    </label>
                </div>

                {failed ? (
                    <BlockMessage tone="error" message="Não foi possível carregar o relatório." onRetry={retry} />
                ) : !report ? (
                    <Skeleton className="h-[420px]" />
                ) : report.income === 0 && report.expense === 0 ? (
                    <BlockMessage message={`Nenhuma renda ou gasto em ${report.year}.`} />
                ) : (
                    <ReportBody report={report} busy={loading} />
                )}
            </div>
        </main>
    );
}

function ReportBody({ report, busy }: { report: AnnualReport; busy: boolean }) {
    const largest = report.topCosts[0];
    const { mostExpensiveMonth } = report;

    return (
        <>
            {report.partial && (
                <p className="rounded-lg border bg-card px-4 py-3 text-sm text-muted-foreground">
                    Contando de janeiro a {monthName(report.lastMonth).toLowerCase()}.
                    {report.upcomingExpense > 0 && <> Já há {formatCurrency(report.upcomingExpense)} em gastos lançados para o resto do ano, fora destes totais.</>}
                </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Kpi label="Taxa de poupança" value={formatPercent(report.savingsRate)} hint={savingsMessage(report)} negative={(report.savingsRate ?? 0) < 0} />
                <Kpi label="Sobra no ano" value={formatCurrency(report.balance)} hint={`${formatCurrency(report.income)} de renda, ${formatCurrency(report.expense)} de gastos`} negative={report.balance < 0} />
                <Kpi
                    label="Mês mais caro"
                    value={mostExpensiveMonth ? monthName(mostExpensiveMonth.month) : "—"}
                    hint={mostExpensiveMonth ? `${formatCurrency(mostExpensiveMonth.expense)}. A média dos meses com gastos é ${formatCurrency(report.averageMonthlyExpense)}` : "Sem gastos no ano"}
                />
                <Kpi
                    label="Maior gasto"
                    value={largest ? formatCurrency(largest.amount) : "—"}
                    hint={largest ? `${largest.description}, ${monthName(largest.month).toLowerCase()}` : "Sem gastos no ano"}
                />
            </div>

            <AnalyticsCard title="Renda e gastos por mês" icon={<BarChart3 className="h-5 w-5 text-indigo-500" />} busy={busy}>
                <AnnualMonthsChart report={report} />
            </AnalyticsCard>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
                <AnalyticsCard title="Total por categoria" icon={<FolderTree className="h-5 w-5 text-indigo-500" />} busy={busy}>
                    {report.categories.length === 0 ? <BlockMessage message="Nenhum gasto no ano." /> : (
                        <ul className="space-y-3">
                            {report.categories.map(category => (
                                <li key={category.id ?? "none"} className="space-y-1">
                                    <Row label={category.name} detail={formatPercent(category.percentage)} value={category.total} />
                                    <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                                        <div className="h-full rounded-full bg-indigo-500" style={{ width: `${ratio(category.total, report.expense)}%` }} />
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </AnalyticsCard>

                <div className="space-y-8">
                    <AnalyticsCard title="Maiores gastos" icon={<Receipt className="h-5 w-5 text-indigo-500" />} subtitle="O maior valor de cada gasto no ano." busy={busy}>
                        {report.topCosts.length === 0 ? <BlockMessage message="Nenhum gasto no ano." /> : (
                            <ol className="space-y-3">
                                {report.topCosts.map(cost => (
                                    <li key={cost.id}>
                                        <Row
                                            label={cost.installmentCount ? `${cost.description} (${cost.installmentNumber}/${cost.installmentCount})` : cost.description}
                                            detail={formatMonthLong({ year: report.year, month: cost.month })}
                                            value={cost.amount}
                                        />
                                    </li>
                                ))}
                            </ol>
                        )}
                    </AnalyticsCard>

                    <AnalyticsCard
                        title="Renda por origem"
                        icon={<Wallet className="h-5 w-5 text-indigo-500" />}
                        subtitle="Soma das rendas cadastradas no app. Confira com seus informes antes de usar no IR."
                        busy={busy}
                    >
                        {report.incomeSources.length === 0 ? <BlockMessage message="Nenhuma renda no ano." /> : (
                            <ul className="space-y-3">
                                {report.incomeSources.map(source => (
                                    <li key={source.contractType ?? "other"}>
                                        <Row label={incomeSourceLabel(source.contractType)} detail={formatPercent(ratio(source.total, report.income))} value={source.total} />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </AnalyticsCard>
                </div>
            </div>
        </>
    );
}

function Kpi({ label, value, hint, negative }: { label: string; value: ReactNode; hint: string; negative?: boolean }) {
    return (
        <div className="rounded-xl border bg-card p-5 shadow-sm">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className={cn("mt-1 text-2xl font-bold", negative && "text-red-600 dark:text-red-400")}>{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
        </div>
    );
}

function Row({ label, detail, value }: { label: string; detail: string; value: number }) {
    return (
        <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate" title={label}>{label}</span>
            <span className="flex shrink-0 items-baseline gap-3">
                <span className="text-xs text-muted-foreground">{detail}</span>
                <span className="font-medium tabular-nums">{formatCurrency(value)}</span>
            </span>
        </div>
    );
}
