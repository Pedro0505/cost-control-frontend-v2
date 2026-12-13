"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { costAnalyticsService } from "@/services/cost-analytics";
import { getAvailableFinancialPeriods } from "@/services/monthly-balance";
import { AnalyticsPeriod, YearMonth } from "@/types/cost-analytics";
import { getApiErrorMessage } from "@/utils/error-handler";
import { flattenAvailablePeriods, periodKey } from "@/utils/cost-analytics-utils";

interface ResourceState<T> {
    data: T | null;
    loading: boolean;
    error: string | null;
}

function useResource<T>(key: string | null, load: () => Promise<T>, fallbackError: string) {
    const [state, setState] = useState<ResourceState<T>>({ data: null, loading: key !== null, error: null });
    const [attempt, setAttempt] = useState(0);
    const loadRef = useRef(load);

    useEffect(() => {
        loadRef.current = load;
    });

    useEffect(() => {
        if (key === null) {
            setState({ data: null, loading: false, error: null });
            return;
        }
        let cancelled = false;
        setState(prev => ({ data: prev.data, loading: true, error: null }));
        loadRef.current()
            .then(data => {
                if (!cancelled) setState({ data, loading: false, error: null });
            })
            .catch(error => {
                if (!cancelled) setState({ data: null, loading: false, error: getApiErrorMessage(error, fallbackError) });
            });
        return () => {
            cancelled = true;
        };
    }, [key, attempt, fallbackError]);

    const retry = useCallback(() => setAttempt(value => value + 1), []);

    return { ...state, retry };
}

export function useAvailableAnalyticsMonths() {
    const [months, setMonths] = useState<YearMonth[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        getAvailableFinancialPeriods()
            .then(data => {
                if (!cancelled) setMonths(flattenAvailablePeriods(data ?? []));
            })
            .catch(() => {
                if (!cancelled) setMonths([]);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    return { months, loading };
}

export function useCategoryBreakdown(month: YearMonth | null) {
    return useResource(
        month ? `${month.year}-${month.month}` : null,
        () => costAnalyticsService.byCategory(month!),
        "Não foi possível carregar a distribuição por categoria."
    );
}

export function useCategoryComparison(month: YearMonth | null, base: YearMonth | null) {
    return useResource(
        month ? `${month.year}-${month.month}_${base ? `${base.year}-${base.month}` : "prev"}` : null,
        () => costAnalyticsService.comparison(month!, base),
        "Não foi possível carregar a comparação."
    );
}

export function useCategoryEvolution(period: AnalyticsPeriod | null, top: number) {
    return useResource(
        period ? `${periodKey(period)}_${top}` : null,
        () => costAnalyticsService.evolution(period!, top),
        "Não foi possível carregar a evolução por categoria."
    );
}

export function useCategoryHistory(costDescriptionId: number | null, period: AnalyticsPeriod | null) {
    return useResource(
        costDescriptionId !== null && period ? `${costDescriptionId}_${periodKey(period)}` : null,
        () => costAnalyticsService.categoryHistory(costDescriptionId!, period!),
        "Não foi possível carregar o histórico da categoria."
    );
}
