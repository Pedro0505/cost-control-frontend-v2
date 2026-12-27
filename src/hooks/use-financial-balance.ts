"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getFinancialBalanceByMonth } from "@/services/financial-balance.service";
import { BalanceSummary } from "@/types/financial-balance";
import { fetchOr } from "@/lib/query-client";
import { queryKeys } from "@/lib/query-keys";

const EMPTY_BALANCE: BalanceSummary = {
    moneySummary: { income: 0, expense: 0, paidExpense: 0, unpaidExpense: 0, balance: 0, ownExpense: 0, receivable: 0, receivablePending: 0, projectedBalance: 0 },
    costs: []
};

export function useFinancialBalance(year: number, month: number) {
    const query = useQuery({
        queryKey: queryKeys.financialBalance(year, month),
        queryFn: () => fetchOr(EMPTY_BALANCE, () => getFinancialBalanceByMonth(year, month, { skipErrorToast: true })),
        placeholderData: keepPreviousData
    });

    const refresh = async () => {
        await query.refetch();
    };

    return {
        data: query.data ?? null,
        loading: query.isPending || (query.isFetching && query.isPlaceholderData),
        refresh
    };
}
