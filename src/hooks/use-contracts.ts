import { useState, useEffect, useCallback } from "react";
import { getContracts } from "@/services/contract";
import { PageResponse, ContractResponseDTO } from "@/types/contract";
import { useLatestRequest } from "@/lib/latest-request";
import { useDataInvalidation } from "@/lib/data-invalidation";

export function useContracts(initialPage = 0, size = 5) {
    const [data, setData] = useState<PageResponse<ContractResponseDTO>>();
    const [page, setPage] = useState(initialPage);
    const startRequest = useLatestRequest();

    const refresh = useCallback(async () => {
        const isCurrent = startRequest();
        const res = await getContracts(page, size);
        if (!isCurrent()) return;
        setData(res);
        if (res.totalPages > 0 && page >= res.totalPages) setPage(res.totalPages - 1);
    }, [page, size, startRequest]);

    useEffect(() => { refresh(); }, [refresh]);
    useDataInvalidation("contracts", refresh);

    return { data, page, setPage, refresh };
}
