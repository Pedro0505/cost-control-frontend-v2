"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shadcn/ui/dialog";
import { Button } from "@/shadcn/ui/button";
import { Checkbox } from "@/shadcn/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shadcn/ui/table";
import { Cost, calculationTypeLabels } from "@/types/cost";
import { CostExportPreview, CostExportResult, CostExportTargetStatus, costExportStatusLabels } from "@/types/cost-export";
import { getCostExportPreview } from "@/services/cost";
import { useExportCost } from "@/hooks/use-export-cost";
import { getApiErrorMessage } from "@/utils/error-handler";
import { allMonths } from "@/utils/date-utils";
import { formatBRL } from "@/utils/currency-utils";

type Props = {
    cost: Cost | null;
    onClose: () => void;
};

const periodKey = (year: number, month: number) => `${year}-${month}`;

const periodLabel = (year: number, month: number) => `${allMonths[month - 1]?.month_name ?? month}/${year}`;

const statusStyles: Record<CostExportTargetStatus, string> = {
    AVAILABLE: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400",
    CREATED: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400",
    DUPLICATE: "bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300",
    SHARES_EXCEED_AMOUNT: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
};

function StatusBadge({ status }: { status: CostExportTargetStatus }) {
    return (
        <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${statusStyles[status]}`}>
            {costExportStatusLabels[status]}
        </span>
    );
}

export function ExportCostModal({ cost, onClose }: Props) {
    const [preview, setPreview] = useState<CostExportPreview | null>(null);
    const [loadingPreview, setLoadingPreview] = useState(false);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [result, setResult] = useState<CostExportResult | null>(null);
    const { execute, loading: exporting } = useExportCost();

    const costId = cost?.id ?? null;

    useEffect(() => {
        if (costId === null) return;
        let cancelled = false;
        setPreview(null);
        setPreviewError(null);
        setSelected(new Set());
        setResult(null);
        setLoadingPreview(true);
        getCostExportPreview(costId, { skipErrorToast: true })
            .then(data => {
                if (!cancelled) setPreview(data);
            })
            .catch(error => {
                if (!cancelled) setPreviewError(getApiErrorMessage(error, "Não foi possível carregar os meses de destino."));
            })
            .finally(() => {
                if (!cancelled) setLoadingPreview(false);
            });
        return () => {
            cancelled = true;
        };
    }, [costId]);

    const availableTargets = preview?.targets.filter(target => target.status === "AVAILABLE") ?? [];
    const allSelected = availableTargets.length > 0 && availableTargets.every(t => selected.has(periodKey(t.referenceYear, t.referenceMonth)));

    const toggle = (key: string, checked: boolean) => {
        setSelected(prev => {
            const next = new Set(prev);
            if (checked) next.add(key);
            else next.delete(key);
            return next;
        });
    };

    const toggleAll = (checked: boolean) => {
        setSelected(checked ? new Set(availableTargets.map(t => periodKey(t.referenceYear, t.referenceMonth))) : new Set());
    };

    const handleExport = async () => {
        if (!preview || selected.size === 0) return;
        const targets = preview.targets
            .filter(t => selected.has(periodKey(t.referenceYear, t.referenceMonth)))
            .map(t => ({ referenceYear: t.referenceYear, referenceMonth: t.referenceMonth }));
        try {
            const response = await execute({ costId: preview.sourceCostId, targets });
            setResult(response);
            if (response.createdCount > 0) {
                toast.success(`Custo exportado para ${response.createdCount} ${response.createdCount === 1 ? "mês" : "meses"}`);
            }
        } catch {
        }
    };

    const handleOpenChange = (open: boolean) => {
        if (!open && !exporting) onClose();
    };

    return (
        <Dialog open={cost !== null} onOpenChange={handleOpenChange}>
            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Exportar custo para outros meses</DialogTitle>
                    <DialogDescription>
                        Copia este custo para os meses escolhidos, como não pago. Custos percentuais são recalculados sobre a renda de cada mês.
                    </DialogDescription>
                </DialogHeader>

                {loadingPreview && (
                    <div className="flex justify-center py-10">
                        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                    </div>
                )}

                {previewError && <p className="py-6 text-center text-sm text-red-500 dark:text-red-400">{previewError}</p>}

                {preview && (
                    <div className="space-y-4">
                        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg bg-slate-50 dark:bg-muted/40 p-4 text-sm">
                            <dt className="text-muted-foreground">Descrição</dt>
                            <dd className="font-medium">{preview.description}</dd>
                            <dt className="text-muted-foreground">Origem</dt>
                            <dd className="font-medium">{periodLabel(preview.sourceReferenceYear, preview.sourceReferenceMonth)}</dd>
                            <dt className="text-muted-foreground">Tipo</dt>
                            <dd className="font-medium">
                                {calculationTypeLabels[preview.calculationType]}
                                {preview.calculationType === "PERCENTAGE" && ` (${preview.percentage}%)`}
                            </dd>
                            <dt className="text-muted-foreground">Valor</dt>
                            <dd className="font-medium">{formatBRL(preview.sourceAmount)}</dd>
                            {preview.sharedAmount > 0 && (
                                <>
                                    <dt className="text-muted-foreground">De outras pessoas</dt>
                                    <dd className="font-medium">{formatBRL(preview.sharedAmount)}</dd>
                                </>
                            )}
                        </dl>

                        {result ? (
                            <ExportResultTable result={result} />
                        ) : preview.targets.length === 0 ? (
                            <p className="py-6 text-center text-sm text-muted-foreground">
                                Nenhum outro mês com renda cadastrada para receber este custo.
                            </p>
                        ) : (
                            <div className="max-h-80 overflow-y-auto border rounded-md">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="w-10">
                                                <Checkbox
                                                    aria-label="Selecionar todos os meses disponíveis"
                                                    checked={allSelected}
                                                    disabled={availableTargets.length === 0 || exporting}
                                                    onCheckedChange={v => toggleAll(!!v)}
                                                />
                                            </TableHead>
                                            <TableHead>Mês</TableHead>
                                            {preview.calculationType === "PERCENTAGE" && <TableHead className="text-right">Renda</TableHead>}
                                            <TableHead className="text-right">Valor</TableHead>
                                            {preview.sharedAmount > 0 && <TableHead className="text-right">Sua parte</TableHead>}
                                            <TableHead>Situação</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {preview.targets.map(target => {
                                            const key = periodKey(target.referenceYear, target.referenceMonth);
                                            const available = target.status === "AVAILABLE";
                                            return (
                                                <TableRow key={key} className={available ? undefined : "text-muted-foreground"}>
                                                    <TableCell className="py-2">
                                                        <Checkbox
                                                            aria-label={`Exportar para ${periodLabel(target.referenceYear, target.referenceMonth)}`}
                                                            checked={selected.has(key)}
                                                            disabled={!available || exporting}
                                                            onCheckedChange={v => toggle(key, !!v)}
                                                        />
                                                    </TableCell>
                                                    <TableCell className="py-2 font-medium">{periodLabel(target.referenceYear, target.referenceMonth)}</TableCell>
                                                    {preview.calculationType === "PERCENTAGE" && (
                                                        <TableCell className="py-2 text-right">{formatBRL(target.targetIncome)}</TableCell>
                                                    )}
                                                    <TableCell className="py-2 text-right">{formatBRL(target.amount)}</TableCell>
                                                    {preview.sharedAmount > 0 && (
                                                        <TableCell className={`py-2 text-right ${target.ownAmount < 0 ? "text-red-500 dark:text-red-400" : ""}`}>
                                                            {formatBRL(target.ownAmount)}
                                                        </TableCell>
                                                    )}
                                                    <TableCell className="py-2"><StatusBadge status={target.status} /></TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    </TableBody>
                                </Table>
                            </div>
                        )}

                        {!result && preview.sharedAmount > 0 && preview.targets.length > 0 && (
                            <p className="text-xs text-muted-foreground">
                                As divisões com outras pessoas também serão copiadas, marcadas como ainda não devolvidas.
                            </p>
                        )}
                    </div>
                )}

                <DialogFooter>
                    {result || !preview ? (
                        <Button variant="outline" onClick={onClose}>Fechar</Button>
                    ) : (
                        <>
                            <Button variant="outline" onClick={onClose} disabled={exporting}>Cancelar</Button>
                            <Button onClick={handleExport} disabled={exporting || selected.size === 0}>
                                {exporting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                                {selected.size > 0 ? `Exportar para ${selected.size} ${selected.size === 1 ? "mês" : "meses"}` : "Exportar"}
                            </Button>
                        </>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function ExportResultTable({ result }: { result: CostExportResult }) {
    return (
        <div className="space-y-3">
            <p className="text-sm">
                <span className="font-medium">{result.createdCount}</span> {result.createdCount === 1 ? "mês recebeu" : "meses receberam"} o custo
                {result.skippedCount > 0 && (
                    <>, <span className="font-medium">{result.skippedCount}</span> {result.skippedCount === 1 ? "foi ignorado" : "foram ignorados"}</>
                )}.
            </p>
            <div className="max-h-80 overflow-y-auto border rounded-md">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Mês</TableHead>
                            <TableHead className="text-right">Valor</TableHead>
                            <TableHead>Resultado</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {result.targets.map(target => (
                            <TableRow key={periodKey(target.referenceYear, target.referenceMonth)}>
                                <TableCell className="py-2 font-medium">{periodLabel(target.referenceYear, target.referenceMonth)}</TableCell>
                                <TableCell className="py-2 text-right">{formatBRL(target.amount)}</TableCell>
                                <TableCell className="py-2"><StatusBadge status={target.status} /></TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
