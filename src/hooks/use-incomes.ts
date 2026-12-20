import { useState, useEffect, useCallback } from "react";
import { IncomePageResponse } from "@/types/income";
import { getIncomes } from "@/services/income";
import { useLatestRequest } from "@/lib/latest-request";
import { useDataInvalidation } from "@/lib/data-invalidation";

export function useIncomes(initialPage: number = 0, size: number = 5) {
    const [data, setData] = useState<IncomePageResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(initialPage);
    const startRequest = useLatestRequest();

    const fetchIncomes = useCallback(async () => {
        const isCurrent = startRequest();
        setLoading(true);
        try {
            const response = await getIncomes(page, size);
            if (!isCurrent()) return;
            setData(response);
            if (response.totalPages > 0 && page >= response.totalPages) setPage(response.totalPages - 1);
        } catch (error) {
            console.error("Erro ao carregar rendas:", error);
        } finally {
            if (isCurrent()) setLoading(false);
        }
    }, [page, size, startRequest]);

    useEffect(() => {
        fetchIncomes();
    }, [fetchIncomes]);

    useDataInvalidation("incomes", fetchIncomes);

    return { data, loading, page, setPage, refresh: fetchIncomes };
}
