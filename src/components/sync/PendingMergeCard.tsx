"use client";

import { useState } from "react";
import { Download, GitMerge, X } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { ConfirmDialog } from "@/components/forms/ConfirmDialog";
import { SyncPendingMerge } from "@/types/sync";

interface Props {
    merge: SyncPendingMerge;
    onDownload: () => void;
    onDismiss: () => Promise<void>;
}

export function PendingMergeCard({ merge, onDownload, onDismiss }: Props) {
    const [confirming, setConfirming] = useState(false);
    const createdAt = new Date(merge.createdAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <div className="flex min-w-0 flex-1 basis-72 gap-2">
                <GitMerge className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                    <p className="font-medium">Falta aplicar o merge no celular</p>
                    <p>O computador foi atualizado em {createdAt}. No app, abra Sincronizar com o computador e toque em Aplicar merge. Sem Wi-Fi, baixe o arquivo e abra por lá.</p>
                </div>
            </div>
            <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={onDownload}><Download className="mr-1 h-4 w-4" /> Baixar arquivo</Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}><X className="mr-1 h-4 w-4" /> Dispensar</Button>
            </div>
            <ConfirmDialog
                open={confirming}
                title="Dispensar este merge?"
                description="O celular não vai mais recebê-lo pelo Wi-Fi. Dispense se você já aplicou pelo arquivo ou se não quer mais atualizar o celular."
                confirmLabel="Dispensar"
                onCancel={() => setConfirming(false)}
                onConfirm={onDismiss}
            />
        </div>
    );
}
