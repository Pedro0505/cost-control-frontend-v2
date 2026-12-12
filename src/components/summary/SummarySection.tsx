"use client";

import { useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { useFinancialBalance } from "@/hooks/use-financial-balance";
import { moveItem, useSummaryLayout } from "@/hooks/use-summary-layout";
import { ArrowDownIcon, ArrowUpIcon, ChevronDown, ChevronUp, CircleDollarSign, GripVertical, Hourglass, TrendingUp, UserIcon, WalletIcon } from "lucide-react";
import { SummaryCard, SummaryCardColor } from "@/components/summary/SummaryCards";
import { MoneySummary } from "@/types/money-summary";
import { formatBRL } from "@/utils/currency-utils";

type Props = {
    year: number;
    month: number;
    overrideSummary?: MoneySummary
};

type CardDefinition = {
    id: string;
    title: string;
    value: string;
    color: SummaryCardColor;
    icon: ReactNode;
    hint?: ReactNode;
};

const COLLAPSED_COUNT = 3;

const DEFAULT_ORDER = ["income", "expense", "toPay", "balance", "ownExpense", "receivable", "projectedBalance"];

const buildCards = (summary: MoneySummary): CardDefinition[] => {
    const { income, expense, paidExpense, unpaidExpense, balance, ownExpense, receivable, receivablePending, projectedBalance } = summary;
    const hasShares = (receivable ?? 0) > 0;
    const paid = paidExpense ?? 0;
    const toPay = unpaidExpense ?? expense - paid;
    const paidPercent = expense > 0 ? Math.round((paid / expense) * 100) : 0;
    const toPayHint = expense === 0
        ? "Nenhuma despesa no mês"
        : toPay <= 0
            ? "Tudo pago"
            : `${formatBRL(paid)} já pago (${paidPercent}%)`;
    const percentOfIncome = (value: number) => Math.round((value / income) * 100);
    const incomeHint = income > 0 ? "Total recebido no mês" : "Nenhuma receita no mês";
    const expenseShare = expense === 0
        ? "Nenhuma despesa no mês"
        : income > 0
            ? `${percentOfIncome(expense)}% da receita`
            : "Sem receita para comparar";
    const expenseHint = hasShares && expense > 0 ? `${expenseShare} · inclui a parte dos outros` : expenseShare;
    const balanceHint = balance < 0
        ? "Despesas acima das receitas"
        : income > 0
            ? `Sobram ${percentOfIncome(balance)}% da receita`
            : "Receitas menos despesas";

    const cards: CardDefinition[] = [
        { id: "income", title: "Receitas", value: formatBRL(income), color: "green", icon: <ArrowUpIcon className="h-4 w-4" />, hint: incomeHint },
        { id: "expense", title: "Despesas", value: formatBRL(expense), color: "red", icon: <ArrowDownIcon className="h-4 w-4" />, hint: expenseHint },
        { id: "toPay", title: "Falta pagar", value: formatBRL(toPay), color: "orange", icon: <Hourglass className="h-4 w-4" />, hint: toPayHint },
        { id: "balance", title: "Saldo", value: formatBRL(balance), color: "blue", icon: <WalletIcon className="h-4 w-4" />, hint: balanceHint },
    ];

    if (hasShares) {
        cards.push(
            { id: "ownExpense", title: "Minha parte", value: formatBRL(ownExpense), color: "slate", icon: <UserIcon className="h-4 w-4" />, hint: "Despesas sem a parte das outras pessoas" },
            { id: "receivable", title: "A receber", value: formatBRL(receivable), color: "amber", icon: <CircleDollarSign className="h-4 w-4" />, hint: receivablePending > 0 ? `${formatBRL(receivablePending)} pendente` : "Tudo já foi devolvido" },
            { id: "projectedBalance", title: "Saldo projetado", value: formatBRL(projectedBalance), color: "violet", icon: <TrendingUp className="h-4 w-4" />, hint: "Se todos devolverem" },
        );
    }

    return cards;
};

export function SummarySection({ year, month, overrideSummary }: Props) {
    const { data, loading } = useFinancialBalance(year, month);
    const { order, setOrder, saveOrder, collapsed, toggleCollapsed } = useSummaryLayout(DEFAULT_ORDER);
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const orderBeforeDrag = useRef<string[] | null>(null);
    const dropped = useRef(false);

    if (loading || !data) {
        return (
            <div className="w-full">
                <div className="max-w-7xl mx-auto px-6 pt-8">
                    <div className="rounded-xl border bg-page-alt p-6 shadow-sm">
                        <div className="h-6 w-24 bg-gray-200 dark:bg-muted animate-pulse mb-4 rounded" />
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                            <div className="h-32 rounded-xl bg-gray-200 dark:bg-muted animate-pulse" />
                            <div className="h-32 rounded-xl bg-gray-200 dark:bg-muted animate-pulse" />
                            <div className="h-32 rounded-xl bg-gray-200 dark:bg-muted animate-pulse" />
                            <div className="h-32 rounded-xl bg-gray-200 dark:bg-muted animate-pulse" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const cards = buildCards(overrideSummary ?? data.moneySummary);
    const sortedCards = [...cards].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    const shownCards = collapsed ? sortedCards.slice(0, COLLAPSED_COUNT) : sortedCards;
    const hiddenCount = sortedCards.length - shownCards.length;
    const visibleIds = shownCards.map(card => card.id);

    const startDrag = (id: string) => {
        orderBeforeDrag.current = order;
        dropped.current = false;
        setDraggingId(id);
    };

    const dragOver = (targetId: string) => {
        if (!draggingId || draggingId === targetId) return;
        setOrder(prev => moveItem(prev, draggingId, targetId));
    };

    const endDrag = () => {
        if (dropped.current) saveOrder(order);
        else if (orderBeforeDrag.current) setOrder(orderBeforeDrag.current);
        orderBeforeDrag.current = null;
        setDraggingId(null);
    };

    const moveWithKeyboard = (id: string, event: KeyboardEvent<HTMLButtonElement>) => {
        const step = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : 0;
        if (!step) return;
        event.preventDefault();
        const targetId = visibleIds[visibleIds.indexOf(id) + step];
        if (targetId) saveOrder(moveItem(order, id, targetId));
    };

    return (
        <section className="w-full">
            <div className="max-w-7xl mx-auto px-6 pt-8">
                <div className="overflow-hidden rounded-xl border bg-page-alt shadow-sm">
                    <div className="p-6">
                        <h2 className="text-xl font-bold text-gray-500 dark:text-slate-400 mb-4">
                            Resumo
                        </h2>

                        <div className={collapsed
                            ? "grid grid-cols-1 md:grid-cols-3 gap-6"
                            : "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6"}
                            onDragOver={(event) => {
                                if (!draggingId) return;
                                event.preventDefault();
                                event.dataTransfer.dropEffect = "move";
                            }}
                            onDrop={(event) => {
                                if (!draggingId) return;
                                event.preventDefault();
                                dropped.current = true;
                            }}
                        >
                            {shownCards.map(({ id, ...card }) => (
                                <SummaryCard
                                    key={id}
                                    {...card}
                                    dragging={draggingId === id}
                                    draggable
                                    className="cursor-grab active:cursor-grabbing"
                                    onDragStart={(event) => {
                                        event.dataTransfer.effectAllowed = "move";
                                        event.dataTransfer.setData("text/plain", id);
                                        startDrag(id);
                                    }}
                                    onDragEnter={() => dragOver(id)}
                                    onDragEnd={endDrag}
                                    dragHandle={
                                        <button
                                            type="button"
                                            aria-label={`Mover ${card.title} (use as setas)`}
                                            title="Arraste para reordenar"
                                            onKeyDown={(event) => moveWithKeyboard(id, event)}
                                            className="rounded p-0.5 text-muted-foreground/50 opacity-0 transition-opacity hover:text-muted-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100"
                                        >
                                            <GripVertical className="h-4 w-4" />
                                        </button>
                                    }
                                />
                            ))}
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={toggleCollapsed}
                        aria-expanded={!collapsed}
                        className="group/bar flex w-full items-center justify-center gap-1.5 border-t border-gray-200 bg-gray-100/70 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-gray-200/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring dark:border-border dark:bg-muted/40 dark:hover:bg-muted/70"
                    >
                        {collapsed ? <ChevronDown className="h-[18px] w-[18px] transition-transform group-hover/bar:translate-y-0.5" /> : <ChevronUp className="h-[18px] w-[18px] transition-transform group-hover/bar:-translate-y-0.5" />}
                        {collapsed
                            ? `Expandir resumo${hiddenCount > 0 ? ` · mais ${hiddenCount} ${hiddenCount === 1 ? "bloco" : "blocos"}` : ""}`
                            : "Recolher resumo"}
                    </button>
                </div>
            </div>
        </section>
    );
}
