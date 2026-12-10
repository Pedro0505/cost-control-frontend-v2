"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shadcn/ui/dialog";
import { Button } from "@/shadcn/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shadcn/ui/table";
import { ContractKind, DeletedContractConflict, DeletedDataAction } from "@/types/contract";
import { formatDateString } from "@/utils/date-utils";

interface Props {
    conflict: DeletedContractConflict | null;
    contractKind: ContractKind | null;
    resolvingAction: DeletedDataAction | null;
    error: string | null;
    onResolve: (action: DeletedDataAction) => void;
    onCancel: () => void;
}

export function DeletedContractDataDialog({ conflict, contractKind, resolvingAction, error, onResolve, onCancel }: Props) {
    const [confirmingDiscard, setConfirmingDiscard] = useState(false);

    useEffect(() => {
        if (!conflict) setConfirmingDiscard(false);
    }, [conflict]);

    const contracts = conflict?.deletedContracts ?? [];
    const options = conflict?.options ?? [];
    const allSameType = contracts.length > 0 && contracts.every(c => c.contractType === contractKind);
    const canReuse = options.includes("REUSE") && allSameType;
    const canDiscard = options.includes("DISCARD");
    const busy = resolvingAction !== null;

    return (
        <Dialog open={!!conflict} onOpenChange={(open) => !open && onCancel()}>
            <DialogContent className="max-w-xl">
                <DialogHeader>
                    <DialogTitle>Dados de contrato excluído</DialogTitle>
                    <DialogDescription>
                        {conflict?.message ?? "O período deste contrato cruza um contrato excluído que ainda guarda rendas e custos."}
                    </DialogDescription>
                </DialogHeader>

                <div className="border rounded-md max-h-60 overflow-y-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Tipo</TableHead>
                                <TableHead>Período</TableHead>
                                <TableHead className="text-right">Rendas</TableHead>
                                <TableHead className="text-right">Custos</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {contracts.map(contract => (
                                <TableRow key={contract.id}>
                                    <TableCell className="py-2 font-medium">{contract.contractType}</TableCell>
                                    <TableCell className="py-2">
                                        {formatDateString(contract.initDate)} - {contract.endDate ? formatDateString(contract.endDate) : "Em aberto"}
                                    </TableCell>
                                    <TableCell className="py-2 text-right">{contract.incomes}</TableCell>
                                    <TableCell className="py-2 text-right">{contract.costs}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>

                {confirmingDiscard ? (
                    <div className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
                        <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                        <span>
                            As rendas e os custos desses contratos excluídos serão apagados definitivamente. Essa ação não pode ser desfeita.
                        </span>
                    </div>
                ) : (
                    <ul className="space-y-2 text-xs text-muted-foreground">
                        <li>
                            <strong className="text-foreground">Reaproveitar dados:</strong> move as rendas e os custos para o novo contrato
                            e recalcula os valores com o valor do novo contrato.
                        </li>
                        <li>
                            <strong className="text-foreground">Descartar dados:</strong> apaga definitivamente as rendas e os custos dos
                            contratos excluídos.
                        </li>
                        {!allSameType && contracts.length > 0 && (
                            <li className="text-amber-600 dark:text-amber-400">
                                Só é possível reaproveitar os dados de contratos excluídos do mesmo tipo ({contractKind}).
                            </li>
                        )}
                    </ul>
                )}

                {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

                <DialogFooter className="gap-2 sm:gap-0">
                    {confirmingDiscard ? (
                        <>
                            <Button variant="outline" onClick={() => setConfirmingDiscard(false)} disabled={busy}>Voltar</Button>
                            <Button variant="destructive" onClick={() => onResolve("DISCARD")} disabled={busy}>
                                {resolvingAction === "DISCARD" && <Loader2 className="w-4 h-4 animate-spin" />}
                                Confirmar descarte
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button variant="outline" onClick={onCancel} disabled={busy}>Cancelar</Button>
                            {canDiscard && (
                                <Button variant="destructive" onClick={() => setConfirmingDiscard(true)} disabled={busy}>
                                    Descartar dados
                                </Button>
                            )}
                            {options.includes("REUSE") && (
                                <Button onClick={() => onResolve("REUSE")} disabled={busy || !canReuse}>
                                    {resolvingAction === "REUSE" && <Loader2 className="w-4 h-4 animate-spin" />}
                                    Reaproveitar dados
                                </Button>
                            )}
                        </>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
