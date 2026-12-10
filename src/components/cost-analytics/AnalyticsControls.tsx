"use client";

import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shadcn/ui/select";
import { Button } from "@/shadcn/ui/button";
import { FieldError } from "@/components/forms/FieldError";
import { cn } from "@/lib/utils";
import { AnalyticsPeriod, YearMonth } from "@/types/cost-analytics";
import { MAX_PERIOD_MONTHS, monthName, validatePeriod } from "@/utils/cost-analytics-utils";

const MONTH_NUMBERS = Array.from({ length: 12 }, (_, i) => i + 1);

interface MonthPickerProps {
    months: YearMonth[];
    value: YearMonth | null;
    onChange: (value: YearMonth) => void;
    disabled?: boolean;
}

export function MonthPicker({ months, value, onChange, disabled }: MonthPickerProps) {
    const years = useMemo(() => Array.from(new Set(months.map(m => m.year))), [months]);
    const monthsOfYear = value ? months.filter(m => m.year === value.year).map(m => m.month).sort((a, b) => a - b) : [];

    return (
        <div className="flex flex-wrap items-center gap-2">
            <Select
                disabled={disabled || years.length === 0}
                value={value ? String(value.year) : ""}
                onValueChange={(v) => {
                    const year = Number(v);
                    const latest = months.find(m => m.year === year);
                    if (latest) onChange(latest);
                }}
            >
                <SelectTrigger className="h-9 w-[100px] bg-card" aria-label="Ano de referência">
                    <SelectValue placeholder="Ano" />
                </SelectTrigger>
                <SelectContent>
                    {years.map(year => <SelectItem key={year} value={String(year)}>{year}</SelectItem>)}
                </SelectContent>
            </Select>
            <Select
                disabled={disabled || !value}
                value={value ? String(value.month) : ""}
                onValueChange={(v) => value && onChange({ year: value.year, month: Number(v) })}
            >
                <SelectTrigger className="h-9 w-[140px] bg-card" aria-label="Mês de referência">
                    <SelectValue placeholder="Mês" />
                </SelectTrigger>
                <SelectContent>
                    {monthsOfYear.map(month => <SelectItem key={month} value={String(month)}>{monthName(month)}</SelectItem>)}
                </SelectContent>
            </Select>
        </div>
    );
}

export type PeriodPreset = 6 | 12 | 24 | "custom";
const PRESETS: { value: PeriodPreset; label: string }[] = [
    { value: 6, label: "6m" },
    { value: 12, label: "12m" },
    { value: 24, label: "24m" },
    { value: "custom", label: "Personalizado" }
];

interface PeriodPickerProps {
    preset: PeriodPreset;
    period: AnalyticsPeriod | null;
    onPresetChange: (preset: Exclude<PeriodPreset, "custom">) => void;
    onCustomApply: (period: AnalyticsPeriod) => void;
    onCustomOpen: () => void;
    disabled?: boolean;
}

function YearMonthSelect({ label, value, years, onChange }: {
    label: string;
    value: YearMonth;
    years: number[];
    onChange: (value: YearMonth) => void;
}) {
    return (
        <div className="flex items-center gap-2">
            <span className="w-9 text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</span>
            <Select value={String(value.month)} onValueChange={(v) => onChange({ ...value, month: Number(v) })}>
                <SelectTrigger className="h-9 w-[130px] bg-card" aria-label={`Mês de ${label.toLowerCase()}`}><SelectValue /></SelectTrigger>
                <SelectContent>{MONTH_NUMBERS.map(m => <SelectItem key={m} value={String(m)}>{monthName(m)}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={String(value.year)} onValueChange={(v) => onChange({ ...value, year: Number(v) })}>
                <SelectTrigger className="h-9 w-[96px] bg-card" aria-label={`Ano de ${label.toLowerCase()}`}><SelectValue /></SelectTrigger>
                <SelectContent>{years.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent>
            </Select>
        </div>
    );
}

export function PeriodPicker({ preset, period, onPresetChange, onCustomApply, onCustomOpen, disabled }: PeriodPickerProps) {
    const [draft, setDraft] = useState<AnalyticsPeriod | null>(period);

    useEffect(() => {
        if (preset !== "custom") setDraft(period);
    }, [preset, period]);

    const years = useMemo(() => {
        const reference = period?.end.year ?? new Date().getFullYear();
        const first = Math.min(reference - 6, draft?.start.year ?? reference);
        const last = Math.max(reference + 1, draft?.end.year ?? reference);
        return Array.from({ length: last - first + 1 }, (_, i) => last - i);
    }, [period, draft]);

    const draftError = draft ? validatePeriod(draft) : null;

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap rounded-lg border border-slate-200 dark:border-border p-0.5 w-fit" role="group" aria-label="Período">
                {PRESETS.map(option => (
                    <button
                        key={option.value}
                        type="button"
                        disabled={disabled}
                        aria-pressed={preset === option.value}
                        onClick={() => option.value === "custom" ? onCustomOpen() : onPresetChange(option.value)}
                        className={cn(
                            "rounded-md px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50",
                            preset === option.value
                                ? "bg-slate-800 text-white dark:bg-primary dark:text-primary-foreground"
                                : "text-muted-foreground hover:text-foreground"
                        )}
                    >
                        {option.label}
                    </button>
                ))}
            </div>

            {preset === "custom" && draft && (
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                        <YearMonthSelect label="De" value={draft.start} years={years} onChange={(start) => setDraft({ ...draft, start })} />
                        <YearMonthSelect label="Até" value={draft.end} years={years} onChange={(end) => setDraft({ ...draft, end })} />
                        <Button size="sm" className="h-9 gap-1.5" disabled={!!draftError} onClick={() => onCustomApply(draft)}>
                            <Check className="h-3.5 w-3.5" /> Aplicar
                        </Button>
                    </div>
                    <FieldError message={draftError} />
                    {!draftError && <p className="text-xs text-muted-foreground">Máximo de {MAX_PERIOD_MONTHS} meses.</p>}
                </div>
            )}
        </div>
    );
}
