"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, QrCode, Smartphone, Trash2, Wifi } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { ConfirmDialog } from "@/components/forms/ConfirmDialog";
import { PairDeviceDialog } from "@/components/sync/PairDeviceDialog";
import { syncService } from "@/services/sync";
import { SyncDevice } from "@/types/sync";

function formatSeen(value: string | null) {
    if (!value) return "ainda não conectou";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "data desconhecida";
    return `última conexão em ${date.toLocaleDateString("pt-BR")} às ${date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
}

export function PairedDevicesCard() {
    const [devices, setDevices] = useState<SyncDevice[] | null>(null);
    const [pairing, setPairing] = useState(false);
    const [removing, setRemoving] = useState<SyncDevice | null>(null);

    const load = useCallback(() => {
        syncService.listDevices().then(setDevices).catch(() => setDevices([]));
    }, []);

    useEffect(() => { load(); }, [load]);

    const handlePairingChange = (open: boolean) => {
        setPairing(open);
        if (!open) load();
    };

    const handleRemove = async () => {
        if (!removing) return;
        await syncService.revokeDevice(removing.id);
        toast.success("Celular removido", { description: `${removing.name} não consegue mais sincronizar até ser pareado de novo.` });
        setRemoving(null);
        load();
    };

    return (
        <div className="bg-card rounded-xl shadow-sm border p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                    <h2 className="font-semibold flex items-center gap-2"><Wifi className="h-4 w-4 text-blue-500" /> Pela rede Wi-Fi</h2>
                    <p className="text-sm text-muted-foreground max-w-2xl">
                        Com o celular pareado, o app envia os dados direto para cá e a prévia abre sozinha nesta tela. Para trazer daqui, toque em
                        {" "}<span className="font-medium text-foreground">Trazer do computador</span> no app.
                    </p>
                </div>
                <Button onClick={() => setPairing(true)}><QrCode className="w-4 h-4 mr-2" /> Parear celular</Button>
            </div>

            {devices === null ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Carregando celulares pareados...</p>
            ) : devices.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhum celular pareado ainda.</p>
            ) : (
                <ul className="divide-y rounded-lg border">
                    {devices.map(device => (
                        <li key={device.id} className="flex items-center justify-between gap-3 px-3 py-2">
                            <div className="flex items-center gap-3 min-w-0">
                                <Smartphone className="h-4 w-4 shrink-0 text-muted-foreground" />
                                <div className="min-w-0">
                                    <p className="text-sm font-medium truncate">{device.name}</p>
                                    <p className="text-xs text-muted-foreground">{formatSeen(device.lastSeenAt)}</p>
                                </div>
                            </div>
                            <Button variant="ghost" size="icon" aria-label={`Remover ${device.name}`} onClick={() => setRemoving(device)}>
                                <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                        </li>
                    ))}
                </ul>
            )}

            <PairDeviceDialog open={pairing} onOpenChange={handlePairingChange} onPaired={load} />
            <ConfirmDialog
                open={removing !== null}
                title="Remover celular pareado?"
                description={removing ? `${removing.name} deixa de sincronizar com este computador. Para voltar, é só parear de novo.` : undefined}
                confirmLabel="Remover"
                destructive
                onCancel={() => setRemoving(null)}
                onConfirm={handleRemove}
            />
        </div>
    );
}
