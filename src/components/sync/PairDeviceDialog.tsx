"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Copy, Loader2, QrCode, AlertTriangle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shadcn/ui/dialog";
import { Button } from "@/shadcn/ui/button";
import { Input } from "@/shadcn/ui/input";
import { Label } from "@/shadcn/ui/label";
import { syncService } from "@/services/sync";
import { SyncDeviceCreated, SyncNetwork } from "@/types/sync";
import { pairingPayload, pairingUrls } from "@/utils/sync-pairing";

interface Props {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onPaired: () => void;
}

export function PairDeviceDialog({ open, onOpenChange, onPaired }: Props) {
    const [name, setName] = useState("Celular");
    const [extraAddress, setExtraAddress] = useState("");
    const [network, setNetwork] = useState<SyncNetwork | null>(null);
    const [creating, setCreating] = useState(false);
    const [created, setCreated] = useState<SyncDeviceCreated | null>(null);

    useEffect(() => {
        if (!open) return;
        setCreated(null);
        setName("Celular");
        syncService.network().then(setNetwork).catch(() => setNetwork(null));
    }, [open]);

    const urls = useMemo(() => (network ? pairingUrls(network, extraAddress) : []), [network, extraAddress]);
    const payload = created ? pairingPayload(created.device.name, created.token, urls) : null;

    const handleCreate = async (event: FormEvent) => {
        event.preventDefault();
        if (!name.trim()) return;
        setCreating(true);
        try {
            setCreated(await syncService.createDevice(name.trim()));
            onPaired();
        } catch {
        } finally {
            setCreating(false);
        }
    };

    const handleCopy = async () => {
        if (!payload) return;
        await navigator.clipboard.writeText(payload);
        toast.success("Código copiado", { description: "Cole no app em Sincronizar › Colar código." });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><QrCode className="h-5 w-5 text-blue-500" /> Parear celular</DialogTitle>
                    <DialogDescription>
                        O celular e o computador precisam estar na mesma rede Wi-Fi. Depois de pareado, o app envia e busca os dados direto, sem arquivo.
                    </DialogDescription>
                </DialogHeader>

                {!created ? (
                    <form onSubmit={handleCreate} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="device-name">Nome do celular</Label>
                            <Input id="device-name" value={name} maxLength={100} onChange={e => setName(e.target.value)} autoFocus />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="device-address">Endereço do computador (opcional)</Label>
                            <Input
                                id="device-address"
                                value={extraAddress}
                                placeholder="ex.: 192.168.0.10:8080"
                                onChange={e => setExtraAddress(e.target.value)}
                            />
                            <p className="text-xs text-muted-foreground">
                                {network && network.addresses.length > 0
                                    ? <>Endereços encontrados: {network.addresses.map(a => `${a}:${network.port}`).join(", ")}. O app testa cada um e usa o que responder.</>
                                    : "Nenhum endereço de rede local encontrado. Informe o IP do computador na rede Wi-Fi."}
                            </p>
                        </div>
                        <div className="flex justify-end">
                            <Button type="submit" disabled={creating || !name.trim()}>
                                {creating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <QrCode className="w-4 h-4 mr-2" />}
                                Gerar QR code
                            </Button>
                        </div>
                    </form>
                ) : (
                    <div className="space-y-4">
                        <div className="flex justify-center">
                            <div className="rounded-xl bg-white p-4 shadow-sm">
                                <QRCodeSVG value={payload ?? ""} size={240} level="M" marginSize={2} title="QR code de pareamento" />
                            </div>
                        </div>
                        <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
                            <li>No app, abra <span className="font-medium text-foreground">Backup › Sincronizar com o computador</span>.</li>
                            <li>Toque em <span className="font-medium text-foreground">Parear com QR code</span> e aponte para esta tela.</li>
                        </ol>
                        {urls.length === 0 && (
                            <p className="flex gap-2 text-sm text-amber-600 dark:text-amber-400">
                                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" /> O QR code está sem endereço do computador. Feche e informe o IP antes de gerar.
                            </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                            O QR code dá acesso só à sincronização. Não o compartilhe; se precisar, remova o celular da lista de pareados.
                        </p>
                        <div className="flex justify-between gap-2">
                            <Button variant="outline" onClick={handleCopy}><Copy className="w-4 h-4 mr-2" /> Copiar código</Button>
                            <Button onClick={() => onOpenChange(false)}>Pronto</Button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
