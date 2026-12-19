"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ChevronDown, ChevronRight, History, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { ConfirmDialog } from "@/components/forms/ConfirmDialog";
import { syncService } from "@/services/sync";
import { SyncBackup, SyncBackupDetails } from "@/types/sync";
import { SyncBackupDiff } from "@/components/sync/SyncBackupDiff";
import { invalidateData } from "@/lib/data-invalidation";

const reasonLabels: Record<SyncBackup["reason"], string> = {
    IMPORT: "Antes de sincronizar",
    RESTORE: "Antes de voltar a uma cópia"
};

const createdAtLabel = (value: string) => new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

const contentLabel = (backup: SyncBackup) =>
    `${backup.monthCount} ${backup.monthCount === 1 ? "mês" : "meses"} e ${backup.contractCount} ${backup.contractCount === 1 ? "contrato" : "contratos"}`;

interface Props {
    refreshKey: number;
    onRestored: () => Promise<void>;
}

export function SyncBackupsCard({ refreshKey, onRestored }: Props) {
    const [backups, setBackups] = useState<SyncBackup[]>([]);
    const [restoring, setRestoring] = useState<SyncBackup | null>(null);
    const [expanded, setExpanded] = useState<number | null>(null);
    const [details, setDetails] = useState<Record<number, SyncBackupDetails>>({});
    const [loadingId, setLoadingId] = useState<number | null>(null);

    const load = useCallback(() => {
        syncService.listBackups().then(setBackups).catch(() => setBackups([]));
        setDetails({});
        setExpanded(null);
    }, []);

    useEffect(() => { load(); }, [load, refreshKey]);

    const toggle = async (backup: SyncBackup) => {
        if (expanded === backup.id) {
            setExpanded(null);
            return;
        }
        setExpanded(backup.id);
        if (details[backup.id]) return;
        setLoadingId(backup.id);
        try {
            const loaded = await syncService.getBackup(backup.id);
            setDetails(current => ({ ...current, [backup.id]: loaded }));
        } catch {
            setExpanded(null);
        } finally {
            setLoadingId(null);
        }
    };

    const handleRestore = async () => {
        if (!restoring) return;
        await syncService.restoreBackup(restoring.id);
        invalidateData("contracts", "incomes", "costs", "financial-balance", "periods");
        toast.success("Dados restaurados", { description: `Tudo voltou a ser como em ${createdAtLabel(restoring.createdAt)}.` });
        load();
        await onRestored();
    };

    if (backups.length === 0) return null;

    return (
        <div className="bg-card rounded-xl shadow-sm border p-5 space-y-3">
            <div className="space-y-1">
                <h2 className="font-semibold flex items-center gap-2"><History className="h-4 w-4 text-amber-500" /> Cópias de segurança</h2>
                <p className="text-sm text-muted-foreground">
                    Antes de cada sincronização, os dados daqui são guardados. As 5 cópias mais recentes ficam disponíveis para desfazer. Clique em uma cópia para ver o que mudou.
                </p>
            </div>
            <ul className="divide-y rounded-lg border">
                {backups.map(backup => (
                    <li key={backup.id}>
                        <div className="flex items-center justify-between gap-3 px-3 py-2">
                            <button type="button" className="flex min-w-0 flex-1 items-start gap-2 text-left" onClick={() => toggle(backup)} aria-expanded={expanded === backup.id}>
                                {loadingId === backup.id
                                    ? <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
                                    : expanded === backup.id
                                        ? <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                                        : <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />}
                                <span className="min-w-0">
                                    <span className="block text-sm font-medium">{createdAtLabel(backup.createdAt)}</span>
                                    <span className="block text-xs text-muted-foreground">{reasonLabels[backup.reason]} · {contentLabel(backup)}</span>
                                </span>
                            </button>
                            <Button variant="outline" size="sm" onClick={() => setRestoring(backup)}>
                                <RotateCcw className="h-4 w-4 mr-1" /> Restaurar
                            </Button>
                        </div>
                        {expanded === backup.id && details[backup.id] && (
                            <div className="border-t bg-muted/20 px-3 py-3">
                                <p className="mb-2 text-xs text-muted-foreground">
                                    {backup.reason === "IMPORT" ? "O que esta sincronização mudou:" : "O que a restauração mudou:"}
                                </p>
                                <SyncBackupDiff details={details[backup.id]} />
                            </div>
                        )}
                    </li>
                ))}
            </ul>
            <ConfirmDialog
                open={restoring !== null}
                title="Voltar a esta cópia?"
                description={restoring
                    ? `Contratos, rendas, gastos e categorias voltam a ser como em ${createdAtLabel(restoring.createdAt)}. O que mudou depois disso sai. Os dados de agora também são guardados em uma cópia. Faturas do cartão não mudam.`
                    : undefined}
                confirmLabel="Restaurar"
                onCancel={() => setRestoring(null)}
                onConfirm={handleRestore}
            />
        </div>
    );
}
