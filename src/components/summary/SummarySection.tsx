import { useFinancialBalance } from "@/hooks/use-financial-balance";
import { ArrowDownIcon, ArrowUpIcon, CircleDollarSign, TrendingUp, UserIcon, WalletIcon } from "lucide-react";
import { SummaryCard } from "@/components/summary/SummaryCards";
import { MoneySummary } from "@/types/money-summary";
import { formatBRL } from "@/utils/currency-utils";

type Props = {
    year: number;
    month: number;
    overrideSummary?: MoneySummary
};


export function SummarySection({ year, month, overrideSummary }: Props) {
    const { data, loading } = useFinancialBalance(year, month);

    if (loading || !data) {
        return (
            <div className="w-full border-b border-gray-200 dark:border-border bg-page-alt">
                <div className="max-w-7xl mx-auto px-6 py-8">
                    <div className="h-6 w-24 bg-gray-200 dark:bg-muted animate-pulse mb-4 rounded" />
                    <div className="grid grid-cols-3 gap-6">
                        <div className="h-32 rounded-xl bg-gray-200 dark:bg-muted animate-pulse" />
                        <div className="h-32 rounded-xl bg-gray-200 dark:bg-muted animate-pulse" />
                        <div className="h-32 rounded-xl bg-gray-200 dark:bg-muted animate-pulse" />
                    </div>
                </div>
            </div>
        );
    }

    const summary = overrideSummary ?? data.moneySummary;

    const { income, expense, balance, ownExpense, receivable, receivablePending, projectedBalance } = summary;
    const hasShares = (receivable ?? 0) > 0;

    return (
        <section className="w-full border-b border-gray-200 dark:border-border bg-page-alt">

            <div className="max-w-7xl mx-auto px-6 py-8">

                <h2 className="text-xl font-bold text-gray-500 dark:text-slate-400 mb-4">
                    Resumo
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <SummaryCard
                        title="Receitas"
                        value={formatBRL(income)}
                        color="green"
                        icon={<ArrowUpIcon className="h-4 w-4" />}
                    />

                    <SummaryCard
                        title="Despesas"
                        value={formatBRL(expense)}
                        hint={hasShares ? "Total pago, incluindo a parte dos outros" : undefined}
                        color="red"
                        icon={<ArrowDownIcon className="h-4 w-4" />}
                    />

                    <SummaryCard
                        title="Saldo"
                        value={formatBRL(balance)}
                        color="blue"
                        icon={<WalletIcon className="h-4 w-4" />}
                    />

                    {hasShares && (
                        <>
                            <SummaryCard
                                title="Minha parte"
                                value={formatBRL(ownExpense)}
                                color="slate"
                                icon={<UserIcon className="h-4 w-4" />}
                                hint="Despesas sem a parte das outras pessoas"
                            />

                            <SummaryCard
                                title="A receber"
                                value={formatBRL(receivable)}
                                color="amber"
                                icon={<CircleDollarSign className="h-4 w-4" />}
                                hint={receivablePending > 0 ? `${formatBRL(receivablePending)} pendente` : "Tudo já foi devolvido"}
                            />

                            <SummaryCard
                                title="Saldo projetado"
                                value={formatBRL(projectedBalance)}
                                color="violet"
                                icon={<TrendingUp className="h-4 w-4" />}
                                hint="Se todos devolverem"
                            />
                        </>
                    )}
                </div>
            </div>
        </section>
    );
}