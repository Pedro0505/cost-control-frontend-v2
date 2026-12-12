"use client";

import { useCallback, useEffect, useState } from "react";
import { costCategoryService } from "@/services/cost-category";
import { AnalyticsPeriod } from "@/types/cost-analytics";
import { CategoryPeriodAnalytics } from "@/types/cost-category";
import { getApiErrorMessage } from "@/utils/error-handler";
import { periodKey } from "@/utils/cost-analytics-utils";
import { useDataInvalidation } from "@/lib/data-invalidation";

export function useCategoryPeriodAnalytics(period: AnalyticsPeriod | null) {
    const [data, setData] = useState<CategoryPeriodAnalytics | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [attempt, setAttempt] = useState(0);
    const key = period ? periodKey(period) : null;

    useEffect(() => {
        if (!period) return;
        let cancelled = false;
        setLoading(true);
        setError(null);
        costCategoryService.analytics(period)
            .then(result => {
                if (!cancelled) setData(result);
            })
            .catch(err => {
                if (!cancelled) setError(getApiErrorMessage(err, "Não foi possível carregar a análise por categoria."));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key, attempt]);

    const retry = useCallback(() => setAttempt(value => value + 1), []);
    useDataInvalidation("costs", retry);

    return { data, loading, error, retry };
}
