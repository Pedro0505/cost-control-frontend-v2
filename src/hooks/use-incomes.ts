import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getIncomes } from "@/services/income";
import { queryKeys } from "@/lib/query-keys";

export function useIncomes(initialPage: number = 0, size: number = 5) {
    const [page, setPage] = useState(initialPage);
    const query = useQuery({
        queryKey: queryKeys.incomes(page, size),
        queryFn: () => getIncomes(page, size),
        placeholderData: keepPreviousData
    });
    const totalPages = query.data?.totalPages ?? 0;

    useEffect(() => {
        if (totalPages > 0 && page >= totalPages) setPage(totalPages - 1);
    }, [page, totalPages]);

    const refresh = async () => {
        await query.refetch();
    };

    return { data: query.data ?? null, loading: query.isFetching, page, setPage, refresh };
}
