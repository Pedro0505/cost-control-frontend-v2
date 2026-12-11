"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { costShareService } from "@/services/cost-share";
import { Receivables } from "@/types/cost-share";
import { invalidateData, useDataInvalidation } from "@/lib/data-invalidation";
import { getApiErrorStatus, handleApiError } from "@/utils/error-handler";
import { fromCents, toCents } from "@/utils/currency-utils";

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

const applyReimbursed = (data: Receivables, shareId: number, reimbursed: boolean): Receivables => {
    let reimbursedDelta = 0;

    const people = data.people.map(person => {
        const target = person.items.find(item => item.shareId === shareId);
        if (!target || target.reimbursed === reimbursed) return person;

        const delta = reimbursed ? toCents(target.amount) : -toCents(target.amount);
        reimbursedDelta += delta;

        return {
            ...person,
            reimbursed: fromCents(toCents(person.reimbursed) + delta),
            pending: fromCents(toCents(person.pending) - delta),
            items: person.items.map(item => (item.shareId === shareId ? { ...item, reimbursed } : item))
        };
    });

    return {
        ...data,
        people,
        totalReimbursed: fromCents(toCents(data.totalReimbursed) + reimbursedDelta),
        totalPending: fromCents(toCents(data.totalPending) - reimbursedDelta)
    };
};

export function useReceivables(year: number, month: number) {
    const [data, setData] = useState<Receivables | null>(null);
    const [loading, setLoading] = useState(true);
    const [toggling, setToggling] = useState<Set<number>>(new Set());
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

    const setReimbursed = useCallback(async (shareId: number, reimbursed: boolean) => {
        setToggling(prev => new Set(prev).add(shareId));
        try {
            const updated = await costShareService.setReimbursed(shareId, reimbursed);
            setData(prev => (prev ? applyReimbursed(prev, shareId, updated.reimbursed) : prev));
            invalidateData("financial-balance");
        } catch {
        } finally {
            setToggling(prev => {
                const next = new Set(prev);
                next.delete(shareId);
                return next;
            });
        }
    }, []);

    return { data, loading, toggling, refresh, setReimbursed };
}
