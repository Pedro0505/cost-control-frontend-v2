"use client";

import { ReactNode, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Briefcase, CalendarDays, FolderTree, GitMerge, Loader2, Monitor, RotateCcw, Smartphone } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { ConfirmDialog } from "@/components/forms/ConfirmDialog";
import { MergeRow } from "@/components/sync/MergeRow";
import { costDetails, incomeDetails } from "@/components/sync/MonthDiffCard";
import { syncService } from "@/services/sync";
import { invalidateData } from "@/lib/data-invalidation";
import { MergeChoice, MergeChoices, MergeContractEntry, MergeEntry, MergeSideSummary, SyncContract, SyncPackage } from "@/types/sync";
import { formatBRL } from "@/utils/currency-utils";
import { formatDateString } from "@/utils/date-utils";
import { contractKeyLabel, contractLabel, money, monthKey, monthLabel } from "@/utils/sync-diff";
import { mergeEntries, monthEntries, planMerge, sameSyncData } from "@/utils/sync-merge";

interface Props {
    computer: SyncPackage;
    phone: SyncPackage;
    fileName: string;
    onMerged: () => Promise<void>;
    onOutdated: (computer: SyncPackage) => void;
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

const contractView = (contract: SyncContract) => ({
    title: contractLabel(contract),
    value: contract.type === "PJ" ? `${money(contract.hourlyRate)}/h` : `${money(contract.netSalary)} líquido`,
    details: [contract.endDate ? `até ${formatDateString(contract.endDate)}` : "sem data de fim"]
});

const contractNote = (entry: MergeContractEntry) => {
    const gone = entry.choice && !entry[entry.choice === "phone" ? "phone" : "computer"];
    const origin = entry.deletedOn === "computer" ? "Apagado no computador." : entry.deletedOn === "phone" ? "Apagado no celular." : "";
    return [origin, gone ? "As rendas dele e os gastos dos meses que só ele cobria saem junto." : ""].filter(Boolean).join(" ") || undefined;
};

const summaryLine = ({ added, changed, removed }: MergeSideSummary) =>
    added + changed + removed === 0
        ? "nenhum item dos meses muda"
        : [
            added && plural(added, "item entra", "itens entram"),
            changed && plural(changed, "muda", "mudam"),
            removed && plural(removed, "sai", "saem")
        ].filter(Boolean).join(", ");

function Group({ icon: Icon, title, aside, children }: { icon: typeof Briefcase; title: string; aside?: ReactNode; children: ReactNode }) {
    return (
        <section className="rounded-xl border bg-card p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-semibold"><Icon className="h-4 w-4 text-muted-foreground" /> {title}</h3>
                {aside}
            </div>
            {children}
        </section>
    );
}

function Rows({ title, children }: { title?: string; children: ReactNode }) {
    return (
        <div className="mt-3">
            {title && <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h4>}
            <ul className="divide-y divide-slate-100 dark:divide-border">{children}</ul>
        </div>
    );
}

export function SyncMerge({ computer, phone, fileName, onMerged, onOutdated }: Props) {
    const [choices, setChoices] = useState<MergeChoices>({});
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [merging, setMerging] = useState(false);
    const plan = useMemo(() => planMerge(computer, phone, choices), [computer, phone, choices]);
    const entries = mergeEntries(plan);

    const choose = (id: string, choice: MergeChoice) => setChoices(current => ({ ...current, [id]: choice }));

    const chooseAll = (items: MergeEntry<unknown>[], choice: MergeChoice) =>
        setChoices(current => ({ ...current, ...Object.fromEntries(items.map(item => [item.id, choice])) }));

    const handleMerge = async () => {
        setMerging(true);
        try {
            const fresh = await syncService.exportPackage();
            if (!sameSyncData(computer, fresh)) {
                toast.warning("Os dados do computador mudaram", { description: "A comparação foi refeita. Confira as escolhas de novo." });
                onOutdated(fresh);
                return;
            }
            await syncService.merge({ computer: plan.computer, device: plan.phone, deviceBase: phone });
            invalidateData("contracts", "incomes", "costs", "financial-balance", "periods");
            toast.success("Merge aplicado no computador", { description: "Agora aplique no celular para os dois ficarem iguais." });
            await onMerged();
        } finally {
            setMerging(false);
        }
    };

    if (plan.equal) {
        return <p className="py-12 text-center font-medium text-muted-foreground">O computador e o celular já estão iguais. Não há nada para mesclar.</p>;
    }

    const blocked = plan.pending > 0 || plan.errors.length > 0;
    const sideButtons = (items: MergeEntry<unknown>[], size: "sm" | "default" = "sm") => (
        <div className="flex flex-wrap gap-2">
            <Button size={size} variant="outline" disabled={merging} onClick={() => chooseAll(items, "computer")}>
                <Monitor className="mr-1 h-4 w-4" /> Tudo do computador
            </Button>
            <Button size={size} variant="outline" disabled={merging} onClick={() => chooseAll(items, "phone")}>
                <Smartphone className="mr-1 h-4 w-4" /> Tudo do celular
            </Button>
        </div>
    );

    return (
        <div className="space-y-6 pb-24">
            <div className="space-y-3 rounded-xl border bg-card p-5 shadow-sm">
                <div className="space-y-1">
                    <h2 className="flex items-center gap-2 font-semibold"><GitMerge className="h-5 w-5 text-blue-500" /> {fileName}</h2>
                    <p className="text-sm text-muted-foreground">
                        Clique no lado que deve valer em cada diferença. O que só existe de um lado já vem marcado para ficar nos dois; clique no lado vazio para remover.
                        O que está igual não aparece.
                    </p>
                </div>
                {entries.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                        {sideButtons(entries)}
                        <Button size="sm" variant="ghost" disabled={merging || Object.keys(choices).length === 0} onClick={() => setChoices({})}>
                            <RotateCcw className="mr-1 h-4 w-4" /> Desfazer escolhas
                        </Button>
                    </div>
                )}
            </div>

            {plan.errors.length > 0 && (
                <div role="alert" className="flex gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <ul className="space-y-1">{plan.errors.map(error => <li key={error}>{error}</li>)}</ul>
                </div>
            )}

            {plan.contracts.length > 0 && (
                <Group icon={Briefcase} title="Contratos">
                    <Rows>
                        {plan.contracts.map(entry => (
                            <MergeRow
                                key={entry.id}
                                entry={entry}
                                label={contractLabel((entry.computer ?? entry.phone)!)}
                                note={contractNote(entry)}
                                disabled={merging}
                                view={contractView}
                                onChoose={choose}
                            />
                        ))}
                    </Rows>
                </Group>
            )}

            {plan.categories.length > 0 && (
                <Group icon={FolderTree} title="Categorias">
                    <Rows>
                        {plan.categories.map(entry => (
                            <MergeRow key={entry.id} entry={entry} label={entry.description} disabled={merging} view={title => ({ title })} onChoose={choose} />
                        ))}
                    </Rows>
                </Group>
            )}

            {plan.months.map(month => (
                <Group key={monthKey(month.year, month.month)} icon={CalendarDays} title={monthLabel(month.year, month.month)} aside={sideButtons(monthEntries(month))}>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Com as escolhas atuais: renda {formatBRL(month.totals.income)}, gastos {formatBRL(month.totals.expense)}, saldo {formatBRL(month.totals.balance)}.
                        {month.unchanged > 0 && ` ${plural(month.unchanged, "item igual fica como está", "itens iguais ficam como estão")}.`}
                    </p>
                    {month.incomes.length > 0 && (
                        <Rows title="Rendas">
                            {month.incomes.map(entry => (
                                <MergeRow
                                    key={entry.id}
                                    entry={entry}
                                    label={(entry.computer ?? entry.phone)!.description}
                                    disabled={merging}
                                    view={income => ({ title: income.description, value: money(income.amount), details: incomeDetails(income) })}
                                    onChoose={choose}
                                />
                            ))}
                        </Rows>
                    )}
                    {month.costs.length > 0 && (
                        <Rows title="Gastos">
                            {month.costs.map(entry => (
                                <MergeRow
                                    key={entry.id}
                                    entry={entry}
                                    label={(entry.computer ?? entry.phone)!.description}
                                    disabled={merging}
                                    view={cost => ({ title: cost.description, value: money(cost.amount), details: costDetails(cost) })}
                                    onChoose={choose}
                                />
                            ))}
                        </Rows>
                    )}
                    {month.pjWorks.length > 0 && (
                        <Rows title="Dias úteis (PJ)">
                            {month.pjWorks.map(entry => (
                                <MergeRow
                                    key={entry.id}
                                    entry={entry}
                                    label={contractKeyLabel((entry.computer ?? entry.phone)!.contractKey)}
                                    disabled={merging}
                                    view={work => ({ title: `${work.businessDays} dias` })}
                                    onChoose={choose}
                                />
                            ))}
                        </Rows>
                    )}
                </Group>
            ))}

            <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3">
                    <p className="text-sm text-muted-foreground" aria-live="polite">
                        {plan.pending > 0
                            ? `${plural(plan.pending, "conflito sem escolha", "conflitos sem escolha")}`
                            : plan.errors.length > 0 ? "As escolhas dos contratos não combinam" : "Tudo escolhido"}
                    </p>
                    <Button onClick={() => setConfirmOpen(true)} disabled={blocked || merging}>
                        {merging ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <GitMerge className="mr-2 h-4 w-4" />}
                        Concluir merge
                    </Button>
                </div>
            </div>

            <ConfirmDialog
                open={confirmOpen}
                title="Concluir merge?"
                description="O computador é atualizado agora, com uma cópia de segurança para desfazer. O celular recebe o mesmo resultado quando você tocar em Aplicar merge no app."
                confirmLabel="Concluir merge"
                destructive={false}
                onCancel={() => setConfirmOpen(false)}
                onConfirm={handleMerge}
            >
                <ul className="list-disc space-y-1 pl-5 text-sm">
                    <li>No computador: {summaryLine(plan.summary.computer)}.</li>
                    <li>No celular: {summaryLine(plan.summary.phone)}.</li>
                    {plan.computer.deleteContracts.length > 0 && <li>Saem do computador: {plan.computer.deleteContracts.map(contractKeyLabel).join(", ")}.</li>}
                    {plan.phone.deleteContracts.length > 0 && <li>Saem do celular: {plan.phone.deleteContracts.map(contractKeyLabel).join(", ")}.</li>}
                </ul>
            </ConfirmDialog>
        </div>
    );
}
