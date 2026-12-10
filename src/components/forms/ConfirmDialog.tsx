"use client";

import { ReactNode, useState } from "react";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shadcn/ui/dialog";
import { Button } from "@/shadcn/ui/button";

interface Props {
    open: boolean;
    title: string;
    description?: ReactNode;
    children?: ReactNode;
    confirmLabel?: string;
    destructive?: boolean;
    onCancel: () => void;
    onConfirm: () => Promise<void>;
}

export function ConfirmDialog({
    open,
    title,
    description,
    children,
    confirmLabel = "Confirmar",
    destructive = true,
    onCancel,
    onConfirm
}: Props) {
    const [confirming, setConfirming] = useState(false);

    const handleConfirm = async () => {
        setConfirming(true);
        try {
            await onConfirm();
            onCancel();
        } catch {
        } finally {
            setConfirming(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(next) => !next && !confirming && onCancel()}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    {description && <DialogDescription>{description}</DialogDescription>}
                </DialogHeader>

                {children}

                <DialogFooter>
                    <Button variant="outline" onClick={onCancel} disabled={confirming}>Cancelar</Button>
                    <Button variant={destructive ? "destructive" : "default"} onClick={handleConfirm} disabled={confirming}>
                        {confirming && <Loader2 className="w-4 h-4 animate-spin" />}
                        {confirmLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
