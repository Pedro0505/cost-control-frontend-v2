import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getContracts } from "@/services/contract";
import { queryKeys } from "@/lib/query-keys";

export function useContracts(initialPage = 0, size = 5) {
    const [page, setPage] = useState(initialPage);
    const query = useQuery({
        queryKey: queryKeys.contracts(page, size),
        queryFn: () => getContracts(page, size),
        placeholderData: keepPreviousData
    });
    const totalPages = query.data?.totalPages ?? 0;

    useEffect(() => {
        if (totalPages > 0 && page >= totalPages) setPage(totalPages - 1);
    }, [page, totalPages]);

    const refresh = async () => {
        await query.refetch();
    };

    return { data: query.data, page, setPage, refresh };
}
