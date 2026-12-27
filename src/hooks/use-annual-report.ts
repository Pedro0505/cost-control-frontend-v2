"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getAnnualReport } from "@/services/annual-report";

export function useAnnualReport(year: number) {
    const query = useQuery({
        queryKey: queryKeys.annualReport(year),
        queryFn: () => getAnnualReport(year),
        placeholderData: keepPreviousData,
        staleTime: 0
    });
    return { report: query.data ?? null, loading: query.isFetching, failed: query.isError, retry: () => query.refetch() };
}
