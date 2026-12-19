"use client";

import { Fragment, useMemo, useState, type JSX } from "react";
import { ArrowRight, ChevronDown, ChevronRight } from "lucide-react";
import { ChangeItem, pastChangeKindLabels } from "@/components/sync/ChangeItem";
import { costDetails, incomeDetails } from "@/components/sync/MonthDiffCard";
import { ContractStatus, ItemDiff, MonthDiff, MonthStatus, MonthTotals, SyncBackupDetails, SyncPjWork } from "@/types/sync";
import { formatBRL } from "@/utils/currency-utils";
import { buildSyncDiff, contractLabel, contractKeyLabel, money, monthLabel } from "@/utils/sync-diff";

const monthStatusLabels: Record<Exclude<MonthStatus, "same">, string> = {
    new: "Mês criado",
    replace: "Substituído",
    "local-only": "Mês removido"
};

const monthStatusStyles: Record<Exclude<MonthStatus, "same">, string> = {
    new: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400",
    replace: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
    "local-only": "bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-400"
};

const contractKinds: Record<Exclude<ContractStatus, "same">, "added" | "changed" | "removed"> = {
    added: "added",
    changed: "changed",
    "local-only": "removed"
};

const emptyTotals: MonthTotals = { income: 0, expense: 0, receivable: 0, balance: 0 };

function Totals({ label, before, after }: { label: string; before: number; after: number }) {
    if (Math.round(before * 100) === Math.round(after * 100)) return null;
    return (
        <span className="inline-flex items-center gap-1 tabular-nums">
            <span className="text-muted-foreground">{label}:</span>
            <span className="text-muted-foreground line-through">{formatBRL(before)}</span>
            <ArrowRight className="h-3 w-3 text-muted-foreground" />
            <span className="font-medium">{formatBRL(after)}</span>
        </span>
    );
}

function Section<T>({ title, diffs, render }: { title: string; diffs: ItemDiff<T>[]; render: (diff: ItemDiff<T>) => JSX.Element }) {
    const changed = diffs.filter(d => d.kind !== "same");
    if (changed.length === 0) return null;
    return (
        <div>
            <h5 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h5>
            <ul className="divide-y divide-slate-100 dark:divide-border">
                {changed.map((d, i) => <Fragment key={i}>{render(d)}</Fragment>)}
            </ul>
        </div>
    );
}

function MonthChanges({ diff }: { diff: MonthDiff }) {
    const [open, setOpen] = useState(false);
    const status = diff.status as Exclude<MonthStatus, "same">;
    const after = status === "local-only" ? emptyTotals : diff.after;

    return (
        <div className="rounded-lg border">
            <button type="button" className="flex w-full items-center gap-2 px-3 py-2 text-left" onClick={() => setOpen(v => !v)}>
                {open ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                <span className="text-sm font-medium">{monthLabel(diff.year, diff.month)}</span>
                <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${monthStatusStyles[status]}`}>{monthStatusLabels[status]}</span>
                <span className="ml-auto flex gap-2 text-xs tabular-nums">
                    {diff.added > 0 && <span className="text-green-600 dark:text-green-400">+{diff.added}</span>}
                    {diff.changed > 0 && <span className="text-amber-600 dark:text-amber-400">~{diff.changed}</span>}
                    {diff.removed > 0 && <span className="text-red-600 dark:text-red-400">−{diff.removed}</span>}
                </span>
            </button>
            {open && (
                <div className="space-y-3 border-t px-3 py-3">
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                        <Totals label="Renda" before={diff.before.income} after={after.income} />
                        <Totals label="Gastos" before={diff.before.expense} after={after.expense} />
                        <Totals label="Saldo" before={diff.before.balance} after={after.balance} />
                    </div>
                    <Section
                        title="Rendas"
                        diffs={diff.incomes}
                        render={d => {
                            const income = (d.incoming ?? d.local)!;
                            return <ChangeItem kind={d.kind} title={income.description} value={money(income.amount)} details={incomeDetails(income)} changes={d.changes} labels={pastChangeKindLabels} />;
                        }}
                    />
                    <Section
                        title="Gastos"
                        diffs={diff.costs}
                        render={d => {
                            const cost = (d.incoming ?? d.local)!;
                            return <ChangeItem kind={d.kind} title={cost.description} value={money(cost.amount)} details={costDetails(cost)} changes={d.changes} labels={pastChangeKindLabels} />;
                        }}
                    />
                    <Section
                        title="Dias úteis (PJ)"
                        diffs={diff.pjWorks}
                        render={(d: ItemDiff<SyncPjWork>) => {
                            const work = (d.incoming ?? d.local)!;
                            return <ChangeItem kind={d.kind} title={contractKeyLabel(work.contractKey)} value={`${work.businessDays} dias`} changes={d.changes} labels={pastChangeKindLabels} />;
                        }}
                    />
                </div>
            )}
        </div>
    );
}

export function SyncBackupDiff({ details }: { details: SyncBackupDetails }) {
    const diff = useMemo(() => buildSyncDiff(details.before, details.after), [details]);
    const contracts = diff.contracts.filter(c => c.status !== "same");
    const months = diff.months.filter(m => m.status !== "same");
    const { newCategories, reassigned } = diff.categories;

    if (contracts.length === 0 && months.length === 0 && newCategories.length === 0 && reassigned.length === 0) {
        return <p className="text-sm text-muted-foreground">Nada mudou nesta sincronização.</p>;
    }

    return (
        <div className="space-y-3">
            {contracts.length > 0 && (
                <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Contratos</h4>
                    <ul className="divide-y divide-slate-100 dark:divide-border">
                        {contracts.map(c => (
                            <ChangeItem
                                key={c.key}
                                kind={contractKinds[c.status as Exclude<ContractStatus, "same">]}
                                title={contractLabel((c.incoming ?? c.local)!)}
                                changes={c.changes}
                                labels={pastChangeKindLabels}
                            />
                        ))}
                    </ul>
                </div>
            )}

            {(newCategories.length > 0 || reassigned.length > 0) && (
                <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Categorias</h4>
                    <ul className="divide-y divide-slate-100 dark:divide-border">
                        {newCategories.map(name => (
                            <ChangeItem key={`n${name}`} kind="added" title={name} details={["Categoria nova"]} labels={pastChangeKindLabels} />
                        ))}
                        {reassigned.map(r => (
                            <ChangeItem
                                key={`r${r.description}`}
                                kind="changed"
                                title={r.description}
                                changes={[{ label: "Categoria", from: r.from ?? "sem categoria", to: r.to }]}
                                labels={pastChangeKindLabels}
                            />
                        ))}
                    </ul>
                </div>
            )}

            {months.length > 0 && (
                <div className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Meses</h4>
                    {months.map(m => <MonthChanges key={`${m.year}-${m.month}`} diff={m} />)}
                </div>
            )}
        </div>
    );
}
