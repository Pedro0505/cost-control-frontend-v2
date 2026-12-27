"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { costShareService } from "@/services/cost-share";
import { CostShareRefundInput, Receivables } from "@/types/cost-share";
import { invalidateData, useDataInvalidation } from "@/lib/data-invalidation";
import { getApiErrorStatus, handleApiError } from "@/utils/error-handler";

const emptyReceivables = (year: number, month: number): Receivables => ({
    year,
    month,
    totalPaid: 0,
    ownAmount: 0,
    totalShared: 0,
    totalReimbursed: 0,
    totalPending: 0,
    people: []
});

export function useReceivables(year: number, month: number) {
    const [data, setData] = useState<Receivables | null>(null);
    const [loading, setLoading] = useState(true);
    const [removing, setRemoving] = useState<Set<number>>(new Set());
    const periodRef = useRef(`${year}-${month}`);

    useEffect(() => {
        const period = `${year}-${month}`;
        periodRef.current = period;
        setLoading(true);
        setData(null);

        costShareService.receivables(year, month, { skipErrorToast: true })
            .then(response => {
                if (periodRef.current === period) setData(response);
            })
            .catch(error => {
                if (periodRef.current !== period) return;
                if (getApiErrorStatus(error) === 404) {
                    setData(emptyReceivables(year, month));
                } else {
                    handleApiError(error);
                }
            })
            .finally(() => {
                if (periodRef.current === period) setLoading(false);
            });
    }, [year, month]);

    const refresh = useCallback(async () => {
        const period = `${year}-${month}`;
        try {
            const response = await costShareService.receivables(year, month, { skipErrorToast: true });
            if (periodRef.current === period) setData(response);
        } catch (error) {
            if (periodRef.current === period && getApiErrorStatus(error) === 404) setData(emptyReceivables(year, month));
        }
    }, [year, month]);

    useDataInvalidation("costs", refresh);

    const addRefund = useCallback(async (shareId: number, input: CostShareRefundInput) => {
        await costShareService.addRefund(shareId, input);
        invalidateData("costs", "financial-balance");
    }, []);

    const removeRefund = useCallback(async (refundId: number) => {
        setRemoving(prev => new Set(prev).add(refundId));
        try {
            await costShareService.removeRefund(refundId);
            invalidateData("costs", "financial-balance");
        } catch {
        } finally {
            setRemoving(prev => {
                const next = new Set(prev);
                next.delete(refundId);
                return next;
            });
        }
    }, []);

    return { data, loading, removing, refresh, addRefund, removeRefund };
}
