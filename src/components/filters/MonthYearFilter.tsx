"use client";

import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shadcn/ui/select";
import { getAvailableFinancialPeriods } from "@/services/monthly-balance";
import { AvailableYear } from "@/types/availability";
import { useDataInvalidation } from "@/lib/data-invalidation";

type Period = {
    year: number;
    month: number;
};

type Props = {
    applied?: Period;
    onApply: (year: number, month: number) => void;
    onClear?: () => void;
};

const hasPeriod = (periods: AvailableYear[], period: Period) =>
    periods.some(y => y.availableYear === period.year && y.availableMonth.some(m => m.value === period.month));

const pickDefaultPeriod = (periods: AvailableYear[]): Period | null => {
    const today = new Date();
    const current = { year: today.getFullYear(), month: today.getMonth() + 1 };

    if (hasPeriod(periods, current)) return current;

    const fallbackYear = periods.find(y => y.availableMonth?.length > 0);
    if (!fallbackYear) return null;

    return { year: fallbackYear.availableYear, month: fallbackYear.availableMonth[0].value };
};

export function MonthYearFilter({ applied, onApply, onClear }: Props) {
    const [data, setData] = useState<AvailableYear[]>([]);
    const [year, setYear] = useState<number | undefined>();
    const [month, setMonth] = useState<number | undefined>();

    const appliedRef = useRef(applied);
    const onApplyRef = useRef(onApply);
    const onClearRef = useRef(onClear);

    useEffect(() => {
        appliedRef.current = applied;
        onApplyRef.current = onApply;
        onClearRef.current = onClear;
    }, [applied, onApply, onClear]);

    const load = useCallback(async () => {
        try {
            const response = (await getAvailableFinancialPeriods()) ?? [];
            setData(response);

            const current = appliedRef.current;
            if (current && hasPeriod(response, current)) return;

            const next = pickDefaultPeriod(response);
            if (next) {
                setYear(next.year);
                setMonth(next.month);
                onApplyRef.current(next.year, next.month);
            } else {
                setYear(undefined);
                setMonth(undefined);
                if (current) onClearRef.current?.();
            }
        } catch (error) {
            console.error(error);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    useDataInvalidation("periods", load);

    const availableMonths = data.find((y) => y.availableYear === year)?.availableMonth ?? [];
    const hasData = data.length > 0;

    const orderedPeriods = useMemo(
        () =>
            data
                .flatMap(y => (y.availableMonth ?? []).map(m => ({ year: y.availableYear, month: m.value })))
                .sort((a, b) => a.year - b.year || a.month - b.month),
        [data]
    );

    const currentIndex = orderedPeriods.findIndex(p => p.year === year && p.month === month);
    const prevPeriod = currentIndex > 0 ? orderedPeriods[currentIndex - 1] : undefined;
    const nextPeriod = currentIndex >= 0 && currentIndex < orderedPeriods.length - 1 ? orderedPeriods[currentIndex + 1] : undefined;

    const goTo = (period?: Period) => {
        if (!period) return;
        setYear(period.year);
        setMonth(period.month);
        onApply(period.year, period.month);
    };

    return (
        <div className="flex items-center gap-4">
            <Button
                variant="outline"
                size="icon"
                className="h-10 w-10 bg-card"
                disabled={!prevPeriod}
                onClick={() => goTo(prevPeriod)}
                aria-label="Mês anterior"
            >
                <ChevronLeft className="h-4 w-4" />
            </Button>

            <div className="flex items-center gap-2">
                <label className="text-sm text-muted-foreground font-medium">Ano</label>
                <Select
                    disabled={!hasData}
                    value={year?.toString() ?? ""}
                    onValueChange={(v) => {
                        const newYear = Number(v);
                        setYear(newYear);
                        const firstMonth = data.find(y => y.availableYear === newYear)?.availableMonth[0];
                        setMonth(firstMonth?.value);
                    }}
                >
                    <SelectTrigger className="w-28 bg-card">
                        <SelectValue placeholder="—" />
                    </SelectTrigger>
                    <SelectContent>
                        {data.map((item) => (
                            <SelectItem key={item.availableYear} value={item.availableYear.toString()}>
                                {item.availableYear}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <div className="flex items-center gap-2">
                <label className="text-sm text-muted-foreground font-medium">Mês</label>
                <Select
                    disabled={!year || availableMonths.length === 0}
                    value={month?.toString() ?? ""}
                    onValueChange={(v) => setMonth(Number(v))}
                >
                    <SelectTrigger className="w-44 bg-card">
                        <SelectValue placeholder="—" />
                    </SelectTrigger>
                    <SelectContent>
                        {availableMonths.map((m) => (
                            <SelectItem key={m.value} value={m.value.toString()}>
                                {m.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            <Button
                className="h-10 px-6 font-bold"
                disabled={!year || !month}
                onClick={() => onApply(year!, month!)}
            >
                Filtrar
            </Button>

            <Button
                variant="outline"
                size="icon"
                className="h-10 w-10 bg-card"
                disabled={!nextPeriod}
                onClick={() => goTo(nextPeriod)}
                aria-label="Próximo mês"
            >
                <ChevronRight className="h-4 w-4" />
            </Button>
        </div>
    );
}
