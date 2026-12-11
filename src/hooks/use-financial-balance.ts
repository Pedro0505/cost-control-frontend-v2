"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getFinancialBalanceByMonth } from "@/services/financial-balance.service";
import { BalanceSummary } from "@/types/financial-balance";
import { useDataInvalidation } from "@/lib/data-invalidation";
import { getApiErrorStatus } from "@/utils/error-handler";

const EMPTY_BALANCE: BalanceSummary = {
    moneySummary: { income: 0, expense: 0, balance: 0, ownExpense: 0, receivable: 0, receivablePending: 0, projectedBalance: 0 },
    costs: []
};

export function useFinancialBalance(year: number, month: number) {
    const [data, setData] = useState<BalanceSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const periodRef = useRef(`${year}-${month}`);

    useEffect(() => {
        const period = `${year}-${month}`;
        periodRef.current = period;
        setLoading(true);

        getFinancialBalanceByMonth(year, month)
            .then(response => {
                if (periodRef.current === period) setData(response);
            })
            .catch(() => undefined)
            .finally(() => {
                if (periodRef.current === period) setLoading(false);
            });
    }, [year, month]);

    const refresh = useCallback(async () => {
        const period = `${year}-${month}`;
        try {
            const response = await getFinancialBalanceByMonth(year, month, { skipErrorToast: true });
            if (periodRef.current === period) setData(response);
        } catch (error) {
            if (periodRef.current === period && getApiErrorStatus(error) === 404) setData(EMPTY_BALANCE);
        }
    }, [year, month]);

    useDataInvalidation("financial-balance", refresh);

    return { data, loading, refresh };
}
