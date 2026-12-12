"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarRange, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { cn } from "@/lib/utils";
import { AnalyticsPeriod, YearMonth } from "@/types/cost-analytics";
import {
    currentYearMonth,
    formatMonthShort,
    fromMonthIndex,
    monthsInPeriod,
    shiftMonth,
    toMonthIndex
} from "@/utils/cost-analytics-utils";

const MONTH_LABELS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
export const MAX_RANGE_MONTHS = 240;

interface Props {
    value: AnalyticsPeriod | null;
    onChange: (period: AnalyticsPeriod) => void;
    availableMonths: YearMonth[];
    disabled?: boolean;
}

interface Preset {
    label: string;
    period: AnalyticsPeriod;
}

const monthsLabel = (count: number) => `${count} ${count === 1 ? "mês" : "meses"}`;

export const formatPeriod = (period: AnalyticsPeriod) =>
    toMonthIndex(period.start) === toMonthIndex(period.end)
        ? formatMonthShort(period.start)
        : `${formatMonthShort(period.start)} – ${formatMonthShort(period.end)}`;

export function MonthRangePicker({ value, onChange, availableMonths, disabled }: Props) {
    const [open, setOpen] = useState(false);
    const [anchor, setAnchor] = useState<number | null>(null);
    const [hover, setHover] = useState<number | null>(null);
    const [draft, setDraft] = useState<AnalyticsPeriod | null>(value);
    const [viewYear, setViewYear] = useState<number>((value?.end ?? currentYearMonth()).year);
    const containerRef = useRef<HTMLDivElement>(null);

    const available = useMemo(() => new Set(availableMonths.map(toMonthIndex)), [availableMonths]);

    const presets = useMemo<Preset[]>(() => {
        const now = currentYearMonth();
        const list: Preset[] = [
            { label: "Este ano", period: { start: { year: now.year, month: 1 }, end: { year: now.year, month: 12 } } },
            { label: "Ano passado", period: { start: { year: now.year - 1, month: 1 }, end: { year: now.year - 1, month: 12 } } },
            { label: "Últimos 3 meses", period: { start: shiftMonth(now, -2), end: now } },
            { label: "Últimos 6 meses", period: { start: shiftMonth(now, -5), end: now } },
            { label: "Últimos 12 meses", period: { start: shiftMonth(now, -11), end: now } }
        ];
        if (availableMonths.length > 0) {
            const indexes = availableMonths.map(toMonthIndex);
            const start = fromMonthIndex(Math.min(...indexes));
            const end = fromMonthIndex(Math.max(...indexes));
            if (monthsInPeriod({ start, end }) <= MAX_RANGE_MONTHS) {
                list.push({ label: "Todo o histórico", period: { start, end } });
            }
        }
        return list;
    }, [availableMonths]);

    useEffect(() => {
        if (!open) return;
        const handle = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false);
        };
        const handleKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
        };
        document.addEventListener("mousedown", handle);
        document.addEventListener("keydown", handleKey);
        return () => {
            document.removeEventListener("mousedown", handle);
            document.removeEventListener("keydown", handleKey);
        };
    }, [open]);

    const openPicker = () => {
        setDraft(value);
        setAnchor(null);
        setHover(null);
        setViewYear((value?.end ?? currentYearMonth()).year);
        setOpen(true);
    };

    const pick = (index: number) => {
        if (anchor === null) {
            setAnchor(index);
            setDraft({ start: fromMonthIndex(index), end: fromMonthIndex(index) });
            return;
        }
        const start = Math.min(anchor, index);
        const end = Math.max(anchor, index);
        setDraft({ start: fromMonthIndex(start), end: fromMonthIndex(end) });
        setAnchor(null);
    };

    const preview = (() => {
        if (anchor !== null && hover !== null) return { start: Math.min(anchor, hover), end: Math.max(anchor, hover) };
        if (draft) return { start: toMonthIndex(draft.start), end: toMonthIndex(draft.end) };
        return null;
    })();

    const draftLength = preview ? preview.end - preview.start + 1 : 0;
    const tooLong = draftLength > MAX_RANGE_MONTHS;

    const apply = (period: AnalyticsPeriod) => {
        onChange(period);
        setOpen(false);
    };

    const renderYear = (year: number) => (
        <div className="space-y-2">
            <p className="text-center text-sm font-semibold text-slate-700 dark:text-slate-200">{year}</p>
            <div className="grid grid-cols-3 gap-1">
                {MONTH_LABELS.map((label, i) => {
                    const index = toMonthIndex({ year, month: i + 1 });
                    const inRange = !!preview && index >= preview.start && index <= preview.end;
                    const isEdge = !!preview && (index === preview.start || index === preview.end);
                    const hasData = available.has(index);
                    return (
                        <button
                            key={label}
                            type="button"
                            onClick={() => pick(index)}
                            onMouseEnter={() => setHover(index)}
                            aria-pressed={inRange}
                            aria-label={`${label} de ${year}`}
                            className={cn(
                                "relative h-9 rounded-md text-sm transition-colors",
                                inRange && !isEdge && "bg-indigo-100 text-indigo-900 dark:bg-indigo-500/20 dark:text-indigo-100",
                                isEdge && "bg-indigo-600 font-semibold text-white dark:bg-indigo-500",
                                !inRange && "hover:bg-muted",
                                !inRange && !hasData && "text-muted-foreground"
                            )}
                        >
                            {label}
                            {hasData && (
                                <span className={cn(
                                    "absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full",
                                    isEdge ? "bg-white" : "bg-emerald-500"
                                )} />
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );

    return (
        <div ref={containerRef} className="relative">
            <Button
                type="button"
                variant="outline"
                disabled={disabled}
                onClick={() => (open ? setOpen(false) : openPicker())}
                className="h-10 gap-2 bg-card"
                aria-haspopup="dialog"
                aria-expanded={open}
            >
                <CalendarRange className="h-4 w-4 text-indigo-500" />
                {value ? (
                    <span className="font-medium">
                        {formatPeriod(value)}
                        <span className="ml-2 text-muted-foreground">· {monthsLabel(monthsInPeriod(value))}</span>
                    </span>
                ) : "Selecionar período"}
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </Button>

            {open && (
                <div
                    role="dialog"
                    aria-label="Selecionar período"
                    className="absolute left-0 z-50 mt-2 w-[min(92vw,640px)] rounded-xl border bg-popover p-4 text-popover-foreground shadow-xl"
                >
                    <div className="flex flex-col gap-4 sm:flex-row">
                        <div className="flex flex-row flex-wrap gap-1 sm:w-40 sm:flex-col">
                            {presets.map(preset => (
                                <button
                                    key={preset.label}
                                    type="button"
                                    onClick={() => apply(preset.period)}
                                    className="rounded-md px-2.5 py-1.5 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                                >
                                    {preset.label}
                                </button>
                            ))}
                        </div>
                        <div className="flex-1 space-y-3" onMouseLeave={() => setHover(null)}>
                            <div className="flex items-center justify-between">
                                <Button type="button" size="icon" variant="ghost" aria-label="Anos anteriores" onClick={() => setViewYear(y => y - 1)}>
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <p className="text-xs text-muted-foreground">
                                    {anchor !== null ? "Clique no mês final" : "Clique no mês inicial e depois no final"}
                                </p>
                                <Button type="button" size="icon" variant="ghost" aria-label="Próximos anos" onClick={() => setViewYear(y => y + 1)}>
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                            </div>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                {renderYear(viewYear - 1)}
                                {renderYear(viewYear)}
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                                <p className={cn("text-xs", tooLong ? "text-red-600 dark:text-red-400" : "text-muted-foreground")}>
                                    {tooLong
                                        ? `O período pode ter no máximo ${MAX_RANGE_MONTHS} meses.`
                                        : draft ? `${formatPeriod(draft)} · ${monthsLabel(draftLength)}` : "Nenhum período selecionado"}
                                    <span className="ml-2 inline-flex items-center gap-1 text-muted-foreground">
                                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> mês com dados
                                    </span>
                                </p>
                                <div className="flex gap-2">
                                    <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancelar</Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        disabled={!draft || tooLong}
                                        onClick={() => draft && apply(draft)}
                                    >
                                        Aplicar
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
