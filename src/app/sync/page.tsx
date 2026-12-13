"use client";

import { ChangeEvent, DragEvent, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeftRight, Cable, Download, FileJson, GitMerge, Inbox, Loader2, Upload, Wifi, X } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { PairedDevicesCard } from "@/components/sync/PairedDevicesCard";
import { SyncBackupsCard } from "@/components/sync/SyncBackupsCard";
import { PendingMergeCard } from "@/components/sync/PendingMergeCard";
import { SyncMerge } from "@/components/sync/SyncMerge";
import { SyncPreview } from "@/components/sync/SyncPreview";
import { syncService } from "@/services/sync";
import { MERGE_FILE_FORMAT, SyncImportResult, SyncInbox, SyncPackage, SyncPendingMerge } from "@/types/sync";
import { parseSyncPackage, syncFileName } from "@/utils/sync-diff";

interface Loaded {
    fileName: string;
    incoming: SyncPackage;
    local: SyncPackage;
    fromInbox: boolean;
}

type Mode = "replace" | "merge";

const modes: { value: Mode; label: string; description: string; icon: typeof GitMerge }[] = [
    { value: "replace", label: "Trazer do celular", description: "Os meses marcados ficam aqui exatamente como no celular.", icon: Download },
    { value: "merge", label: "Mesclar os dois", description: "Escolha item a item o que fica de cada lado. No fim, os dois ficam iguais.", icon: GitMerge }
];

const INBOX_POLL_MS = 3000;

function receivedAtLabel(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return `${date.toLocaleDateString("pt-BR")} às ${date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
}

function downloadJson(data: unknown, fileName: string) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

export default function SyncPage() {
    const [exporting, setExporting] = useState(false);
    const [reading, setReading] = useState(false);
    const [dragging, setDragging] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [loaded, setLoaded] = useState<Loaded | null>(null);
    const [lastResult, setLastResult] = useState<SyncImportResult | null>(null);
    const [backupsVersion, setBackupsVersion] = useState(0);
    const [inbox, setInbox] = useState<SyncInbox | null>(null);
    const [mode, setMode] = useState<Mode>("replace");
    const [pendingMerge, setPendingMerge] = useState<SyncPendingMerge | null>(null);
    const pendingMergeRef = useRef<SyncPendingMerge | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const openedInboxRef = useRef<string | null>(null);
    const loadedRef = useRef<Loaded | null>(null);

    useEffect(() => {
        loadedRef.current = loaded;
    }, [loaded]);

    const updatePendingMerge = useCallback((merge: SyncPendingMerge | null) => {
        pendingMergeRef.current = merge;
        setPendingMerge(merge);
    }, []);

    const openInbox = useCallback(async (entry: SyncInbox) => {
        setError(null);
        setLastResult(null);
        openedInboxRef.current = entry.receivedAt;
        try {
            const incoming = parseSyncPackage(JSON.stringify(entry.data));
            const local = await syncService.exportPackage();
            setLoaded({ fileName: `Enviado pelo ${entry.deviceName} em ${receivedAtLabel(entry.receivedAt)}`, incoming, local, fromInbox: true });
        } catch (e) {
            if (e instanceof Error && !("isAxiosError" in e)) setError(e.message);
        }
    }, []);

    useEffect(() => {
        let active = true;
        const poll = async () => {
            if (document.hidden) return;
            try {
                const entry = await syncService.pendingInbox();
                if (!active) return;
                setInbox(entry);
                const current = loadedRef.current;
                if (entry && entry.receivedAt !== openedInboxRef.current && (!current || current.fromInbox)) {
                    toast.info("Dados recebidos do celular", { description: `${entry.deviceName} enviou ${entry.data.months.length} meses. Confira a prévia.` });
                    openInbox(entry);
                }
            } catch {
            }
            try {
                const previous = pendingMergeRef.current;
                const merge = await syncService.pendingMerge();
                if (!active || previous !== pendingMergeRef.current || merge?.createdAt === previous?.createdAt) return;
                if (previous && !merge) toast.success("Celular atualizado", { description: "O merge foi aplicado. Os dois lados estão iguais." });
                updatePendingMerge(merge);
            } catch {
            }
        };
        poll();
        const id = window.setInterval(poll, INBOX_POLL_MS);
        return () => {
            active = false;
            window.clearInterval(id);
        };
    }, [openInbox, updatePendingMerge]);

    const discardInbox = async () => {
        await syncService.clearInbox();
        setInbox(null);
        if (loaded?.fromInbox) setLoaded(null);
    };

    const handleExport = async () => {
        setExporting(true);
        try {
            const data = await syncService.exportPackage();
            downloadJson(data, syncFileName("web"));
            toast.success("Arquivo gerado", { description: `${data.months.length} meses e ${data.contracts.length} contratos prontos para o celular.` });
        } catch {
        } finally {
            setExporting(false);
        }
    };

    const readFile = async (file: File) => {
        setError(null);
        setLastResult(null);
        setReading(true);
        try {
            const incoming = parseSyncPackage(await file.text());
            const local = await syncService.exportPackage();
            setLoaded({ fileName: file.name, incoming, local, fromInbox: false });
        } catch (e) {
            setLoaded(null);
            if (e instanceof Error && !("isAxiosError" in e)) setError(e.message);
        } finally {
            setReading(false);
            if (inputRef.current) inputRef.current.value = "";
        }
    };

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) readFile(file);
    };

    const handleDrop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files?.[0];
        if (file) readFile(file);
    };

    const handleImported = async (result: SyncImportResult) => {
        setLastResult(result);
        setBackupsVersion(version => version + 1);
        if (!loaded) return;
        if (loaded.fromInbox) {
            await syncService.clearInbox();
            setInbox(null);
        }
        const local = await syncService.exportPackage();
        setLoaded({ ...loaded, local });
    };

    const handleMerged = async () => {
        setLastResult(null);
        setBackupsVersion(version => version + 1);
        if (loaded?.fromInbox) {
            await syncService.clearInbox();
            setInbox(null);
        }
        setLoaded(null);
        updatePendingMerge(await syncService.pendingMerge());
    };

    const reloadLocal = (local: SyncPackage) => setLoaded(current => current && { ...current, local });

    const downloadMerge = () => {
        if (pendingMerge) downloadJson({ format: MERGE_FILE_FORMAT, ...pendingMerge }, syncFileName("web").replace("-sync-", "-merge-"));
    };

    const dismissMerge = async () => {
        await syncService.clearPendingMerge();
        updatePendingMerge(null);
    };

    const handleRestored = async () => {
        setLastResult(null);
        updatePendingMerge(null);
        if (!loaded) return;
        const local = await syncService.exportPackage();
        setLoaded({ ...loaded, local });
    };

    return (
        <main className="min-h-screen bg-page">
            <section className="w-full border-b border-gray-200 dark:border-border">
                <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
                    <div className="space-y-1">
                        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                            <ArrowLeftRight className="w-6 h-6 text-blue-500" /> Sincronizar com o celular
                        </h1>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                            Leve os dados daqui para o app do celular, ou traga do app para cá, mês a mês. Você pode trazer meses inteiros ou mesclar os dois lados, escolhendo item a item.
                        </p>
                    </div>

                    <PairedDevicesCard />

                    <SyncBackupsCard refreshKey={backupsVersion} onRestored={handleRestored} />

                    <h2 className="pt-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-2">
                        <FileJson className="h-4 w-4" /> Por arquivo
                    </h2>

                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="bg-card rounded-xl shadow-sm border p-5 space-y-3">
                            <h2 className="font-semibold flex items-center gap-2"><Download className="h-4 w-4 text-blue-500" /> Enviar para o celular</h2>
                            <p className="text-sm text-muted-foreground">
                                Gera um arquivo com todos os meses, contratos e pessoas daqui. No app, abra <span className="font-medium text-foreground">Backup › Sincronizar com o computador</span> e escolha o arquivo.
                            </p>
                            <Button onClick={handleExport} disabled={exporting}>
                                {exporting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
                                Gerar arquivo de sincronização
                            </Button>
                        </div>

                        <div
                            className={`bg-card rounded-xl shadow-sm border p-5 space-y-3 transition-colors ${dragging ? "border-primary ring-2 ring-primary/30" : ""}`}
                            onDragOver={e => { e.preventDefault(); setDragging(true); }}
                            onDragLeave={() => setDragging(false)}
                            onDrop={handleDrop}
                        >
                            <h2 className="font-semibold flex items-center gap-2"><Upload className="h-4 w-4 text-green-500" /> Trazer do celular</h2>
                            <p className="text-sm text-muted-foreground">
                                Escolha (ou arraste aqui) o arquivo gerado no app. Nada é alterado até você conferir a prévia e confirmar.
                            </p>
                            <input ref={inputRef} type="file" accept="application/json,.json" className="hidden" onChange={handleChange} />
                            <Button variant="outline" onClick={() => inputRef.current?.click()} disabled={reading}>
                                {reading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
                                Escolher arquivo do celular
                            </Button>
                            {error && <p className="text-sm text-red-500 dark:text-red-400">{error}</p>}
                        </div>
                    </div>

                    <div className="grid gap-3 text-sm text-muted-foreground md:grid-cols-2">
                        <p className="flex gap-2"><Cable className="h-4 w-4 shrink-0 mt-0.5" /> <span><span className="font-medium text-foreground">Por cabo:</span> conecte o celular no modo &quot;Transferência de arquivos&quot; e copie o arquivo para a pasta Download dele (ou de lá para o computador).</span></p>
                        <p className="flex gap-2"><Wifi className="h-4 w-4 shrink-0 mt-0.5" /> <span><span className="font-medium text-foreground">Pelo Wi-Fi:</span> no app, toque em &quot;Compartilhar&quot; e envie pelo Quick Share (ou Nearby Share) para o computador; daqui, envie o arquivo do mesmo jeito para o celular.</span></p>
                    </div>
                </div>
            </section>

            <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
                {inbox && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-200">
                        <p className="flex items-center gap-2">
                            <Inbox className="h-4 w-4 shrink-0" />
                            <span><span className="font-medium">{inbox.deviceName}</span> enviou {inbox.data.months.length} meses em {receivedAtLabel(inbox.receivedAt)}.</span>
                        </p>
                        <div className="flex gap-2">
                            {!loaded?.fromInbox && <Button size="sm" onClick={() => openInbox(inbox)}>Ver prévia</Button>}
                            <Button size="sm" variant="outline" onClick={discardInbox}><X className="h-4 w-4 mr-1" /> Descartar</Button>
                        </div>
                    </div>
                )}
                {lastResult && (
                    <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-500/30 dark:bg-green-500/10 dark:text-green-300">
                        Sincronização concluída: {lastResult.monthsReplaced} meses atualizados, {lastResult.incomesImported} rendas e {lastResult.costsImported} gastos gravados,
                        {" "}{lastResult.contractsCreated} contratos criados, {lastResult.contractsUpdated} atualizados, {lastResult.contractsDeleted} apagados, {lastResult.peopleCreated} pessoas novas e {lastResult.categoriesCreated ?? 0} categorias novas.
                        A prévia abaixo já mostra o estado atual.
                    </div>
                )}
                {pendingMerge && <PendingMergeCard merge={pendingMerge} onDownload={downloadMerge} onDismiss={dismissMerge} />}
                {loaded && (
                    <div role="radiogroup" aria-label="Como sincronizar" className="grid gap-3 sm:grid-cols-2">
                        {modes.map(({ value, label, description, icon: Icon }) => (
                            <button
                                key={value}
                                type="button"
                                role="radio"
                                aria-checked={mode === value}
                                onClick={() => setMode(value)}
                                className={`rounded-xl border bg-card p-4 text-left shadow-sm transition-colors ${mode === value ? "border-primary ring-1 ring-primary/40" : "hover:border-primary/40"}`}
                            >
                                <span className="flex items-center gap-2 font-semibold"><Icon className="h-4 w-4 text-blue-500" /> {label}</span>
                                <span className="mt-1 block text-sm text-muted-foreground">{description}</span>
                            </button>
                        ))}
                    </div>
                )}
                {loaded && mode === "merge" ? (
                    <SyncMerge
                        key={`merge-${loaded.fileName}-${loaded.local.exportedAt}`}
                        computer={loaded.local}
                        phone={loaded.incoming}
                        fileName={loaded.fileName}
                        onMerged={handleMerged}
                        onOutdated={reloadLocal}
                    />
                ) : loaded ? (
                    <SyncPreview
                        key={`${loaded.fileName}-${loaded.local.exportedAt}`}
                        local={loaded.local}
                        incoming={loaded.incoming}
                        fileName={loaded.fileName}
                        onImported={handleImported}
                    />
                ) : (
                    <p className="py-12 text-center text-gray-400 font-medium">
                        Envie do app pelo Wi-Fi ou escolha um arquivo do celular para ver a prévia do que vai mudar.
                    </p>
                )}
            </div>
        </main>
    );
}
