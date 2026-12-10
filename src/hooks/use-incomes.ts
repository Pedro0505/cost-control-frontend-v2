import { useState, useEffect, useCallback } from "react";
import { IncomePageResponse } from "@/types/income";
import { getIncomes } from "@/services/income";
import { useDataInvalidation } from "@/lib/data-invalidation";

export function useIncomes(initialPage: number = 0, size: number = 5) {
    const [data, setData] = useState<IncomePageResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(initialPage);

    const fetchIncomes = useCallback(async () => {
        setLoading(true);
        try {
            const response = await getIncomes(page, size);
            setData(response);
            if (response.totalPages > 0 && page >= response.totalPages) setPage(response.totalPages - 1);
        } catch (error) {
            console.error("Erro ao carregar rendas:", error);
        } finally {
            setLoading(false);
        }
    }, [page, size]);

    useEffect(() => {
        fetchIncomes();
    }, [fetchIncomes]);

    useDataInvalidation("incomes", fetchIncomes);

    return { data, loading, page, setPage, refresh: fetchIncomes };
}
