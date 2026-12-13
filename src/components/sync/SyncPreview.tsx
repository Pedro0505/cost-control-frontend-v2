"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, BookOpenText, FileText, Loader2, Users, Briefcase, FolderTree } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { Checkbox } from "@/shadcn/ui/checkbox";
import { ConfirmDialog } from "@/components/forms/ConfirmDialog";
import { ChangeItem } from "@/components/sync/ChangeItem";
import { MonthDiffCard } from "@/components/sync/MonthDiffCard";
import { syncService } from "@/services/sync";
import { invalidateData } from "@/lib/data-invalidation";
import { ContractDiff, MonthDiff, SyncImportResult, SyncPackage } from "@/types/sync";
import { formatBRL } from "@/utils/currency-utils";
import { formatDateString } from "@/utils/date-utils";
import { reconcileContracts } from "@/utils/sync-contracts";
import { buildSyncDiff, contractKeyLabel, contractLabel, diffCategories, findNewPeople, money, monthKey, monthLabel, sourceLabel } from "@/utils/sync-diff";

interface Props {
    local: SyncPackage;
    incoming: SyncPackage;
    fileName: string;
    onImported: (result: SyncImportResult) => Promise<void>;
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

const selectableMonth = (diff: MonthDiff) => diff.status === "new" || diff.status === "replace";

function formatExportedAt(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "data desconhecida";
    return date.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function contractValue(diff: ContractDiff) {
    const contract = (diff.incoming ?? diff.local)!;
    return contract.type === "PJ" ? `${money(contract.hourlyRate)}/h` : `${money(contract.netSalary)} líquido`;
}

function contractDetails(diff: ContractDiff) {
    const contract = (diff.incoming ?? diff.local)!;
    const details = [contract.endDate ? `até ${formatDateString(contract.endDate)}` : "sem data de fim"];
    if (diff.status === "local-only") details.push("só existe aqui, continua como está");
    if (diff.status === "added") details.push("será criado");
    return details;
}

export function SyncPreview({ local: localPackage, incoming: incomingPackage, fileName, onImported }: Props) {
    const [restoreDeleted, setRestoreDeleted] = useState(false);
    const [applyDeletions, setApplyDeletions] = useState(true);
    const reconciliation = useMemo(
        () => reconcileContracts(localPackage, incomingPackage, { restoreDeleted, applyDeletions }),
        [localPackage, incomingPackage, restoreDeleted, applyDeletions]
    );
    const { local, incoming, renames, removals, deletedHere, archivedMonths } = reconciliation;
    const diff = useMemo(() => buildSyncDiff(local, incoming), [local, incoming]);
    const [unselected, setUnselected] = useState<Set<string>>(() => new Set());
    const [updateContracts, setUpdateContracts] = useState(true);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [importing, setImporting] = useState(false);

    const selectable = diff.months.filter(selectableMonth);
    const selected = new Set(selectable.map(m => monthKey(m.year, m.month)).filter(key => !unselected.has(key)));
    const fileMonths = diff.months.filter(m => m.status !== "local-only");
    const archived = diff.months.filter(m => archivedMonths.includes(monthKey(m.year, m.month)));
    const localOnly = diff.months.filter(m => m.status === "local-only" && !archived.includes(m));
    const appliedRemovals = applyDeletions ? removals : [];
    const removalKeys = new Set(appliedRemovals.map(c => c.key));
    const chosen = selectable.filter(m => selected.has(monthKey(m.year, m.month)));
    const chosenNew = chosen.filter(m => m.status === "new");
    const chosenReplace = chosen.filter(m => m.status === "replace");
    const newContracts = diff.contracts.filter(c => c.status === "added");
    const changedContracts = diff.contracts.filter(c => c.status === "changed");
    const visibleContracts = diff.contracts.filter(c => c.status !== "same" && !removals.some(r => r.key === c.key));
    const sameContracts = diff.contracts.filter(c => c.status === "same").length;

    const chosenKeys = new Set(chosen.map(m => monthKey(m.year, m.month)));
    const categoryDiff = diffCategories(local, incoming);
    const newPeople = findNewPeople(local, incoming.months.filter(m => chosenKeys.has(monthKey(m.year, m.month))));

    const totals = chosen.reduce(
        (acc, m) => ({
            added: acc.added + m.added,
            changed: acc.changed + m.changed,
            removed: acc.removed + m.removed,
            balance: acc.balance + (m.after.balance - m.before.balance)
        }),
        { added: 0, changed: 0, removed: 0, balance: 0 }
    );

    const hasWork = chosen.length > 0 || newContracts.length > 0 || (updateContracts && changedContracts.length > 0)
        || renames.length > 0 || appliedRemovals.length > 0;

    const toggle = (key: string, checked: boolean) =>
        setUnselected(prev => {
            const next = new Set(prev);
            if (checked) next.delete(key);
            else next.add(key);
            return next;
        });

    const handleImport = async () => {
        setImporting(true);
        try {
            const result = await syncService.importPackage({
                data: incoming,
                months: chosen.map(m => ({ year: m.year, month: m.month })),
                updateContracts,
                deleteContracts: [...removalKeys],
                renameContracts: renames.map(({ from, to }) => ({ from, to }))
            });
            invalidateData("contracts", "incomes", "costs", "financial-balance", "periods");
            toast.success("Dados sincronizados", {
                description: `${plural(result.monthsReplaced, "mês atualizado", "meses atualizados")}.`
            });
            await onImported(result);
        } finally {
            setImporting(false);
        }
    };

    const storyLines = [
        chosenNew.length > 0 && `${plural(chosenNew.length, "mês novo vai ser criado", "meses novos vão ser criados")}: ${chosenNew.map(m => monthLabel(m.year, m.month)).join(", ")}.`,
        chosenReplace.length > 0 && `${plural(chosenReplace.length, "mês vai ser substituído", "meses vão ser substituídos")} pelos dados do arquivo: ${chosenReplace.map(m => monthLabel(m.year, m.month)).join(", ")}.`,
        chosen.length > 0 && `No total, ${plural(totals.added, "item entra", "itens entram")}, ${plural(totals.changed, "muda", "mudam")} e ${plural(totals.removed, "sai", "saem")}. O saldo somado desses meses ${totals.balance === 0 ? "não muda" : `${totals.balance > 0 ? "sobe" : "cai"} ${formatBRL(Math.abs(totals.balance))}`}.`,
        newContracts.length > 0 && `${plural(newContracts.length, "contrato novo vai ser criado", "contratos novos vão ser criados")}: ${newContracts.map(c => contractLabel(c.incoming!)).join(", ")}.`,
        changedContracts.length > 0 && (updateContracts
            ? `${plural(changedContracts.length, "contrato existente vai ser atualizado", "contratos existentes vão ser atualizados")} com os valores do arquivo.`
            : `${plural(changedContracts.length, "contrato tem", "contratos têm")} valores diferentes, mas vão ficar como estão aqui.`),
        ...renames.map(r => `O início do contrato ${contractKeyLabel(r.from)} vai mudar para ${contractKeyLabel(r.to).split(" desde ")[1]}.`),
        appliedRemovals.length > 0 && `${plural(appliedRemovals.length, "contrato apagado no arquivo vai ser apagado aqui", "contratos apagados no arquivo vão ser apagados aqui")}, com as rendas dele${appliedRemovals.length === 1 ? "" : "s"}: ${appliedRemovals.map(contractLabel).join(", ")}.`,
        archived.length > 0 && `${plural(archived.length, "mês que só esse período cobria sai", "meses que só esse período cobria saem")} junto: ${archived.map(m => monthLabel(m.year, m.month)).join(", ")}.`,
        deletedHere.length > 0 && (restoreDeleted
            ? `${plural(deletedHere.length, "contrato que você apagou aqui vai voltar", "contratos que você apagou aqui vão voltar")}: ${deletedHere.map(contractLabel).join(", ")}.`
            : `${plural(deletedHere.length, "contrato do arquivo foi apagado aqui e não vai voltar", "contratos do arquivo foram apagados aqui e não vão voltar")}: ${deletedHere.map(contractLabel).join(", ")}.`),
        newPeople.length > 0 && `${plural(newPeople.length, "pessoa nova entra", "pessoas novas entram")} na divisão de gastos: ${newPeople.join(", ")}.`,
        categoryDiff.newCategories.length > 0 && `${plural(categoryDiff.newCategories.length, "categoria nova vai ser criada", "categorias novas vão ser criadas")}: ${categoryDiff.newCategories.join(", ")}.`,
        categoryDiff.reassigned.length > 0 && `${plural(categoryDiff.reassigned.length, "descrição recebe", "descrições recebem")} a categoria do arquivo (vale para todos os meses).`,
        selectable.length - chosen.length > 0 && `${plural(selectable.length - chosen.length, "mês com diferença não foi marcado e continua", "meses com diferença não foram marcados e continuam")} como está aqui.`,
        localOnly.length > 0 && `${plural(localOnly.length, "mês só existe aqui e não será tocado", "meses só existem aqui e não serão tocados")}.`
    ].filter(Boolean) as string[];

    return (
        <div className="space-y-6 pb-24">
            <div className="rounded-xl border bg-card p-5 shadow-sm space-y-4">
                <div className="flex items-start gap-3">
                    <FileText className="mt-0.5 h-5 w-5 text-blue-500" />
                    <div className="space-y-1">
                        <h2 className="font-semibold">{fileName}</h2>
                        <p className="text-sm text-muted-foreground">
                            Veio do <span className="font-medium text-foreground">{sourceLabel(incoming.source)}</span>, gerado em {formatExportedAt(incoming.exportedAt)}.
                            Tem {plural(fileMonths.length, "mês", "meses")} e {plural(incoming.contracts.length, "contrato", "contratos")}.
                        </p>
                    </div>
                </div>

                <div className="rounded-lg bg-slate-50 dark:bg-muted/40 p-4">
                    <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                        <BookOpenText className="h-4 w-4 text-amber-500" /> O que vai acontecer
                    </h3>
                    {hasWork ? (
                        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
                            {storyLines.map(line => <li key={line}>{line}</li>)}
                        </ul>
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            {selectable.length === 0
                                ? "Os dados do arquivo já estão iguais aos daqui. Nada para trazer."
                                : "Nenhum mês marcado. Marque os meses que você quer trazer do arquivo."}
                        </p>
                    )}
                </div>
            </div>

            {(visibleContracts.length > 0 || removals.length > 0 || deletedHere.length > 0) && (
                <section className="rounded-xl border bg-card p-5 shadow-sm space-y-3">
                    <h3 className="flex items-center gap-2 font-semibold">
                        <Briefcase className="h-4 w-4 text-muted-foreground" /> Contratos
                    </h3>
                    <ul className="divide-y divide-slate-100 dark:divide-border">
                        {removals.map(contract => (
                            <ChangeItem
                                key={contract.key}
                                kind={applyDeletions ? "removed" : "same"}
                                title={contractLabel(contract)}
                                details={[applyDeletions ? "apagado no arquivo, vai ser apagado aqui" : "apagado no arquivo, mas continua aqui"]}
                            />
                        ))}
                        {!restoreDeleted && deletedHere.map(contract => (
                            <ChangeItem key={contract.key} kind="same" title={contractLabel(contract)} details={["apagado aqui, não vai voltar"]} />
                        ))}
                        {visibleContracts.map(c => (
                            <ChangeItem
                                key={c.key}
                                kind={c.status === "added" ? "added" : c.status === "changed" ? (updateContracts ? "changed" : "same") : "same"}
                                title={contractLabel((c.incoming ?? c.local)!)}
                                value={contractValue(c)}
                                details={contractDetails(c)}
                                changes={updateContracts ? c.changes : []}
                            />
                        ))}
                    </ul>
                    {sameContracts > 0 && <p className="text-xs text-muted-foreground">{plural(sameContracts, "contrato igual", "contratos iguais")} nos dois lados.</p>}
                    {removals.length > 0 && (
                        <label className="flex items-center gap-2 text-sm">
                            <Checkbox checked={applyDeletions} onCheckedChange={v => setApplyDeletions(!!v)} disabled={importing} />
                            Apagar aqui os contratos que foram apagados no arquivo
                        </label>
                    )}
                    {deletedHere.length > 0 && (
                        <label className="flex items-center gap-2 text-sm">
                            <Checkbox checked={restoreDeleted} onCheckedChange={v => setRestoreDeleted(!!v)} disabled={importing} />
                            Trazer de volta os contratos que você apagou aqui
                        </label>
                    )}
                    {changedContracts.length > 0 && (
                        <label className="flex items-center gap-2 text-sm">
                            <Checkbox checked={updateContracts} onCheckedChange={v => setUpdateContracts(!!v)} disabled={importing} />
                            Atualizar os contratos existentes com os valores do arquivo
                        </label>
                    )}
                    <p className="text-xs text-muted-foreground">
                        Contratos novos do arquivo sempre são criados, porque as rendas dependem deles. Rendas de meses não marcados não são recalculadas.
                    </p>
                </section>
            )}

            {(categoryDiff.newCategories.length > 0 || categoryDiff.reassigned.length > 0) && (
                <section className="rounded-xl border bg-card p-5 shadow-sm space-y-2">
                    <h3 className="flex items-center gap-2 font-semibold">
                        <FolderTree className="h-4 w-4 text-muted-foreground" /> Categorias
                    </h3>
                    {categoryDiff.newCategories.length > 0 && (
                        <p className="text-sm text-muted-foreground">Novas: {categoryDiff.newCategories.join(", ")}</p>
                    )}
                    {categoryDiff.reassigned.length > 0 && (
                        <ul className="space-y-1 text-sm">
                            {categoryDiff.reassigned.map(item => (
                                <li key={item.description} className="flex flex-wrap gap-1">
                                    <span className="font-medium">{item.description}:</span>
                                    <span className="text-muted-foreground line-through">{item.from ?? "sem categoria"}</span>
                                    <span>→ {item.to}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            )}

            {newPeople.length > 0 && (
                <section className="rounded-xl border bg-card p-5 shadow-sm">
                    <h3 className="flex items-center gap-2 font-semibold">
                        <Users className="h-4 w-4 text-muted-foreground" /> Pessoas novas na divisão
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">{newPeople.join(", ")}</p>
                </section>
            )}

            <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">Meses do arquivo</h3>
                    {selectable.length > 0 && (
                        <div className="flex gap-2">
                            <Button size="sm" variant="outline" disabled={importing} onClick={() => setUnselected(new Set())}>
                                Marcar todos com diferença
                            </Button>
                            <Button size="sm" variant="ghost" disabled={importing} onClick={() => setUnselected(new Set(selectable.map(m => monthKey(m.year, m.month))))}>
                                Desmarcar
                            </Button>
                        </div>
                    )}
                </div>
                {fileMonths.length === 0 && <p className="text-sm text-muted-foreground">O arquivo não tem nenhum mês com dados.</p>}
                {fileMonths.map(m => (
                    <MonthDiffCard
                        key={monthKey(m.year, m.month)}
                        diff={m}
                        selected={selected.has(monthKey(m.year, m.month))}
                        disabled={importing}
                        onToggle={checked => toggle(monthKey(m.year, m.month), checked)}
                    />
                ))}
            </section>

            {localOnly.length > 0 && (
                <section className="space-y-3">
                    <h3 className="font-semibold">Meses que só existem aqui</h3>
                    <p className="text-sm text-muted-foreground">Não estão no arquivo. Nada muda neles.</p>
                    {localOnly.map(m => (
                        <MonthDiffCard key={monthKey(m.year, m.month)} diff={m} selected={false} onToggle={() => {}} />
                    ))}
                </section>
            )}

            <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80">
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3">
                    <p className="text-sm text-muted-foreground">
                        {chosen.length > 0
                            ? <>{plural(chosen.length, "mês marcado", "meses marcados")} <ArrowRight className="inline h-3 w-3" /> serão trocados pelos dados do arquivo</>
                            : "Nenhum mês marcado"}
                    </p>
                    <Button onClick={() => setConfirmOpen(true)} disabled={!hasWork || importing}>
                        {importing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Trazer dados
                    </Button>
                </div>
            </div>

            <ConfirmDialog
                open={confirmOpen}
                title="Confirmar sincronização?"
                description="Os dados daqui serão trocados pelos do arquivo nos meses marcados. Antes disso, uma cópia de segurança é guardada para você poder desfazer."
                confirmLabel="Sim, trazer dados"
                onCancel={() => setConfirmOpen(false)}
                onConfirm={handleImport}
            >
                <ul className="list-disc space-y-1 pl-5 text-sm">
                    {storyLines.map(line => <li key={line}>{line}</li>)}
                </ul>
            </ConfirmDialog>
        </div>
    );
}
