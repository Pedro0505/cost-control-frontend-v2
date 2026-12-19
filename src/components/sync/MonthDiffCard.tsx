"use client";

import { Fragment, useState, type JSX } from "react";
import { ArrowRight, ChevronDown, ChevronRight } from "lucide-react";
import { Checkbox } from "@/shadcn/ui/checkbox";
import { ItemDiff, MonthDiff, MonthStatus, SyncCost, SyncIncome, SyncPjWork } from "@/types/sync";
import { ChangeItem } from "@/components/sync/ChangeItem";
import { formatBRL } from "@/utils/currency-utils";
import { formatDateString } from "@/utils/date-utils";
import { contractKeyLabel, money, monthLabel, toNumber } from "@/utils/sync-diff";

const statusLabels: Record<MonthStatus, string> = {
    new: "Mês novo",
    replace: "Será substituído",
    same: "Igual",
    "local-only": "Só existe aqui"
};

const statusStyles: Record<MonthStatus, string> = {
    new: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400",
    replace: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
    same: "bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300",
    "local-only": "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400"
};

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

function story(diff: MonthDiff, selected: boolean): string {
    if (diff.status === "local-only") return "Este mês só existe aqui. Ele não está no arquivo e continua exatamente como está.";
    if (diff.status === "same") return "Os dois sistemas têm os mesmos dados neste mês. Não há nada para trazer.";
    if (!selected) return "Mês não selecionado: nada muda aqui. Marque para trazer os dados do arquivo.";

    const incomes = diff.incomes.filter(d => d.incoming).length;
    const costs = diff.costs.filter(d => d.incoming).length;
    if (diff.status === "new") {
        return `Este mês ainda não existe aqui. Ele vai ser criado com ${plural(incomes, "renda", "rendas")} e ${plural(costs, "gasto", "gastos")}, exatamente como no arquivo.`;
    }

    const parts = [
        diff.added && `${plural(diff.added, "item entra", "itens entram")}`,
        diff.changed && `${plural(diff.changed, "item muda", "itens mudam")}`,
        diff.removed && `${plural(diff.removed, "item sai", "itens saem")}`,
        diff.unchanged && `${plural(diff.unchanged, "item fica igual", "itens ficam iguais")}`
    ].filter(Boolean);
    return `O que existe aqui neste mês será apagado e trocado pelo que veio do arquivo: ${parts.join(", ")}.`;
}

function TotalDelta({ label, before, after, inverse = false, showAfter }: { label: string; before: number; after: number; inverse?: boolean; showAfter: boolean }) {
    const delta = Math.round((after - before) * 100) / 100;
    const good = inverse ? delta < 0 : delta > 0;
    return (
        <div className="rounded-lg bg-slate-50 dark:bg-muted/40 px-3 py-2">
            <p className="text-xs text-muted-foreground">{label}</p>
            {showAfter && delta !== 0 ? (
                <div className="flex flex-wrap items-center gap-1.5 text-sm tabular-nums">
                    <span className="text-muted-foreground line-through">{formatBRL(before)}</span>
                    <ArrowRight className="h-3 w-3 text-muted-foreground" />
                    <span className="font-semibold">{formatBRL(after)}</span>
                    <span className={`text-xs font-medium ${good ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                        ({delta > 0 ? "+" : ""}{formatBRL(delta)})
                    </span>
                </div>
            ) : (
                <p className="text-sm font-semibold tabular-nums">{formatBRL(showAfter ? after : before)}</p>
            )}
        </div>
    );
}

export function costDetails(cost: SyncCost): string[] {
    const details = [cost.calculationType === "PERCENTAGE" ? `${toNumber(cost.percentage)}% da renda` : "Fixo"];
    if (cost.recurrent) details.push("Recorrente");
    details.push(cost.paid ? "Pago" : "Não pago");
    cost.shares.forEach(share => details.push(`${share.person}: ${money(share.amount)}${share.reimbursed ? " (devolvido)" : ""}`));
    return details;
}

export function incomeDetails(income: SyncIncome): string[] {
    const details = [formatDateString(income.referenceDate), contractKeyLabel(income.contractKey)];
    if (income.manualAmount) details.push("Valor informado à mão");
    return details;
}

function Section<T>({ title, diffs, render }: { title: string; diffs: ItemDiff<T>[]; render: (diff: ItemDiff<T>) => JSX.Element }) {
    const [showSame, setShowSame] = useState(false);
    if (diffs.length === 0) return null;

    const changed = diffs.filter(d => d.kind !== "same");
    const same = diffs.filter(d => d.kind === "same");

    return (
        <div>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h4>
            <ul className="divide-y divide-slate-100 dark:divide-border">
                {changed.map((d, i) => <Fragment key={`c${i}`}>{render(d)}</Fragment>)}
                {showSame && same.map((d, i) => <Fragment key={`s${i}`}>{render(d)}</Fragment>)}
            </ul>
            {same.length > 0 && (
                <button type="button" className="mt-1 text-xs text-muted-foreground hover:text-foreground underline-offset-2 hover:underline" onClick={() => setShowSame(v => !v)}>
                    {showSame ? "Esconder itens iguais" : `+ ${plural(same.length, "item igual", "itens iguais")}`}
                </button>
            )}
        </div>
    );
}

interface Props {
    diff: MonthDiff;
    selected: boolean;
    disabled?: boolean;
    onToggle: (checked: boolean) => void;
}

export function MonthDiffCard({ diff, selected, disabled, onToggle }: Props) {
    const selectable = diff.status === "new" || diff.status === "replace";
    const [open, setOpen] = useState(selectable);
    const applying = selectable && selected;
    const title = monthLabel(diff.year, diff.month);

    return (
        <div className={`rounded-xl border bg-card shadow-sm transition-colors ${applying ? "border-primary/60 ring-1 ring-primary/30" : ""}`}>
            <div className="flex items-center gap-3 px-4 py-3">
                <Checkbox
                    aria-label={`Trazer ${title}`}
                    checked={applying}
                    disabled={!selectable || disabled}
                    onCheckedChange={v => onToggle(!!v)}
                />
                <button type="button" className="flex flex-1 items-center gap-2 text-left" onClick={() => setOpen(v => !v)}>
                    {open ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                    <span className="font-semibold">{title}</span>
                    <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${statusStyles[diff.status]}`}>{statusLabels[diff.status]}</span>
                </button>
                {diff.status === "replace" && (
                    <span className="hidden sm:flex gap-2 text-xs tabular-nums">
                        {diff.added > 0 && <span className="text-green-600 dark:text-green-400">+{diff.added}</span>}
                        {diff.changed > 0 && <span className="text-amber-600 dark:text-amber-400">~{diff.changed}</span>}
                        {diff.removed > 0 && <span className="text-red-600 dark:text-red-400">−{diff.removed}</span>}
                    </span>
                )}
            </div>

            {open && (
                <div className="space-y-4 border-t px-4 py-4">
                    <p className="text-sm text-slate-600 dark:text-slate-300">{story(diff, applying)}</p>

                    <div className="grid gap-2 sm:grid-cols-3">
                        <TotalDelta label="Renda do mês" before={diff.before.income} after={diff.after.income} showAfter={applying} />
                        <TotalDelta label="Gastos do mês" before={diff.before.expense} after={diff.after.expense} inverse showAfter={applying} />
                        <TotalDelta label="Saldo" before={diff.before.balance} after={diff.after.balance} showAfter={applying} />
                    </div>

                    <Section
                        title="Rendas"
                        diffs={diff.incomes}
                        render={d => {
                            const income = (d.incoming ?? d.local)!;
                            return <ChangeItem kind={d.kind} title={income.description} value={money(income.amount)} details={incomeDetails(income)} changes={d.changes} />;
                        }}
                    />
                    <Section
                        title="Gastos"
                        diffs={diff.costs}
                        render={d => {
                            const cost = (d.incoming ?? d.local)!;
                            return <ChangeItem kind={d.kind} title={cost.description} value={money(cost.amount)} details={costDetails(cost)} changes={d.changes} />;
                        }}
                    />
                    <Section
                        title="Dias úteis (PJ)"
                        diffs={diff.pjWorks}
                        render={(d: ItemDiff<SyncPjWork>) => {
                            const work = (d.incoming ?? d.local)!;
                            return <ChangeItem kind={d.kind} title={contractKeyLabel(work.contractKey)} value={`${work.businessDays} dias`} changes={d.changes} />;
                        }}
                    />
                </div>
            )}
        </div>
    );
}
