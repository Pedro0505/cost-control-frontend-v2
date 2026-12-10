import { useState, useEffect, useCallback } from "react";
import { getContracts } from "@/services/contract";
import { PageResponse, ContractResponseDTO } from "@/types/contract";
import { useDataInvalidation } from "@/lib/data-invalidation";

export function useContracts(initialPage = 0, size = 5) {
    const [data, setData] = useState<PageResponse<ContractResponseDTO>>();
    const [page, setPage] = useState(initialPage);

    const refresh = useCallback(async () => {
        const res = await getContracts(page, size);
        setData(res);
        if (res.totalPages > 0 && page >= res.totalPages) setPage(res.totalPages - 1);
    }, [page, size]);

    useEffect(() => { refresh(); }, [refresh]);
    useDataInvalidation("contracts", refresh);

    return { data, page, setPage, refresh };
}
