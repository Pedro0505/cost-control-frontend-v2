import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/shadcn/ui/dialog";
import { Button } from "@/shadcn/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shadcn/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shadcn/ui/table";
import { RefreshCw, Search, ArrowRight } from "lucide-react";
import { getAvailableFinancialPeriods } from "@/services/monthly-balance";
import {  getPreviewRecurrentCostsForImport } from "@/services/cost";
import { AvailableYear } from "@/types/availability";
import { PreviewImportCosts } from "@/types/cost";
import { useImportCosts } from "@/hooks/use-import-costs";
import { formatBRL } from "@/utils/currency-utils";

interface SelectedPeriod {
    year: number;
    month: number;
}

const EMPTY_PERIOD: SelectedPeriod = { year: 0, month: 0 };

const previousPeriod = ({ year, month }: SelectedPeriod): SelectedPeriod =>
    month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };

const periodExists = (data: AvailableYear[], period: SelectedPeriod) =>
    data.some(y => y.availableYear === period.year && y.availableMonth.some(m => m.value === period.month));

type Props = {
    year: number;
    month: number;
};

export function ImportRecurrentModal({ year, month }: Props) {
    const [open, setOpen] = useState(false);
    const [data, setData] = useState<AvailableYear[]>([]);
    const [source, setSource] = useState<SelectedPeriod>({ year: 0, month: 0 });
    const [target, setTarget] = useState<SelectedPeriod>({ year: 0, month: 0 });
    const [previewCosts, setPreviewCosts] = useState<PreviewImportCosts[]>([]);
    const [searched, setSearched] = useState(false);
    const [searching, setSearching] = useState(false);
    const importable = previewCosts.filter(cost => !cost.sharesExceedAmount);
    const { execute, loading: importing } = useImportCosts();

    useEffect(() => {
        if (!open) return;
        const selected = { year, month };
        setTarget(selected);
        setSource(EMPTY_PERIOD);
        setPreviewCosts([]);
        setSearched(false);
        getAvailableFinancialPeriods().then(response => {
            const periods = response ?? [];
            setData(periods);
            const previous = previousPeriod(selected);
            setSource(periodExists(periods, previous) ? previous : EMPTY_PERIOD);
        });
    }, [open, year, month]);

    const isValidPeriod = (period: SelectedPeriod) => period.year > 0 && period.month >= 1 && period.month <= 12;
    const isSameDate = source.year === target.year && source.month === target.month && source.year !== 0;
    const canSearch = isValidPeriod(source) && isValidPeriod(target) && !isSameDate;

    const handleSearchSource = async () => {
        if (!canSearch) return;
        setSearching(true);
        try {
            const response = await getPreviewRecurrentCostsForImport({
                sourceReferenceYear: source.year,
                sourceReferenceMonth: source.month,
                targetReferenceYear: target.year,
                targetReferenceMonth: target.month
            });
            setPreviewCosts(response);
            setSearched(true);
        } finally {
            setSearching(false);
        }
    };

    const handleImport = async () => {
        if (!canSearch) return;
        await execute({
            sourceReferenceYear: source.year,
            sourceReferenceMonth: source.month,
            targetReferenceYear: target.year,
            targetReferenceMonth: target.month
        });
        setOpen(false);
    };


    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" className="gap-2 border-primary text-primary hover:bg-primary/5">
                    <RefreshCw className="w-4 h-4" /> Transferir Recorrentes
                </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Transferir Custos Recorrentes</DialogTitle>
                </DialogHeader>

                <div className="grid grid-cols-11 gap-4 items-center py-6">
                    <div className="col-span-5 space-y-4 p-4 bg-gray-50 dark:bg-muted/40 rounded-lg">
                        <p className="text-xs font-bold uppercase text-gray-500 dark:text-slate-400">Origem (Fonte)</p>
                        <PeriodSelector data={data} value={source} onChange={period => { setSource(period); setPreviewCosts([]); setSearched(false); }} />
                    </div>

                    <div className="col-span-1 flex justify-center">
                        <ArrowRight className="text-gray-300 dark:text-slate-500" />
                    </div>

                    <div className="col-span-5 space-y-4 p-4 bg-gray-50 dark:bg-muted/40 rounded-lg">
                        <p className="text-xs font-bold uppercase text-gray-500 dark:text-slate-400">Destino (Alvo)</p>
                        <PeriodSelector data={data} value={target} onChange={period => { setTarget(period); setPreviewCosts([]); setSearched(false); }} />
                    </div>
                </div>

                {isSameDate && <p className="text-xs text-red-500 dark:text-red-400 text-center -mt-4 mb-4">A origem e o destino não podem ser iguais.</p>}

                <div className="flex justify-center mb-6">
                    <Button onClick={handleSearchSource} disabled={!canSearch || searching} variant="secondary" className="gap-2">
                        {searching ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                        Buscar Custos Recorrentes
                    </Button>
                </div>

                {searched && previewCosts.length === 0 && (
                    <p className="text-center text-sm text-muted-foreground">
                        Nenhum custo recorrente novo para importar. Os que já existem no destino não são repetidos.
                    </p>
                )}

                {previewCosts.length > 0 && (
                    <div className="space-y-4">
                        <div className="max-h-60 overflow-y-auto border rounded-md">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Descrição</TableHead>
                                        <TableHead className="text-right">Valor</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {previewCosts.map(cost => (
                                        <TableRow key={cost.id}>
                                            <TableCell className="py-2">{cost.description}</TableCell>
                                            <TableCell className="py-2 text-right font-medium">
                                                {formatBRL(cost.amount)}
                                                {cost.sharedAmount > 0 && (
                                                    <span className="block text-xs font-normal text-amber-600 dark:text-amber-400">
                                                        {formatBRL(cost.sharedAmount)} de outras pessoas
                                                    </span>
                                                )}
                                                {cost.sharesExceedAmount && (
                                                    <span className="block text-xs font-normal text-red-600 dark:text-red-400">
                                                        Não será importado: as partes passam do valor
                                                    </span>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                        {importable.some(cost => cost.sharedAmount > 0) && (
                            <p className="text-xs text-muted-foreground">
                                As divisões com outras pessoas também serão copiadas, marcadas como ainda não devolvidas.
                            </p>
                        )}
                        <div className="flex justify-end">
                            <Button onClick={handleImport} disabled={importing || !canSearch || importable.length === 0} className="px-10">
                                {importing ? "Importando..." : "Confirmar Importação"}
                            </Button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}

interface PeriodSelectorProps {
    data: AvailableYear[];
    value: SelectedPeriod;
    onChange: (period: SelectedPeriod) => void;
}

function PeriodSelector({ data, value, onChange }: PeriodSelectorProps) {
    const months = data.find(y => y.availableYear === value.year)?.availableMonth ?? [];
    return (
        <div className="grid grid-cols-2 gap-2">
            <Select
                value={value.year > 0 ? value.year.toString() : ""}
                onValueChange={v => onChange({ year: Number(v), month: 0 })}
            >
                <SelectTrigger><SelectValue placeholder="Ano" /></SelectTrigger>
                <SelectContent>
                    {data.map(y => (
                        <SelectItem key={y.availableYear} value={y.availableYear.toString()}>
                            {y.availableYear}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <Select
                value={value.month > 0 ? value.month.toString() : ""}
                onValueChange={v => onChange({ ...value, month: Number(v) })}
                disabled={value.year === 0}
            >
                <SelectTrigger><SelectValue placeholder="Mês" /></SelectTrigger>
                <SelectContent>
                    {months.map(m => (
                        <SelectItem key={m.value} value={m.value.toString()}>
                            {m.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}
