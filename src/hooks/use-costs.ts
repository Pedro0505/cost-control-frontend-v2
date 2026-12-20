import { useState, useEffect, useCallback } from "react";
import { getCosts, deleteCost, updateCost } from "@/services/cost";
import { Cost, UpdateCostInput } from "@/types/cost";
import { MoneySummary } from "@/types/money-summary";
import { useLatestRequest } from "@/lib/latest-request";
import { useDataInvalidation } from "@/lib/data-invalidation";
import { getApiErrorStatus } from "@/utils/error-handler";
import { pendingOf } from "@/utils/cost-share-utils";

export function useCosts(year: number, month: number) {
    const [costs, setCosts] = useState<Cost[]>([]);
    const [loading, setLoading] = useState(false);
    const startRequest = useLatestRequest();

    const fetchCosts = useCallback(async () => {
        const isCurrent = startRequest();
        setLoading(true);
        try {
            const data = await getCosts(year, month);
            if (isCurrent()) setCosts(data);
        } finally {
            if (isCurrent()) setLoading(false);
        }
    }, [year, month, startRequest]);

    useEffect(() => {
        fetchCosts();
    }, [fetchCosts]);

    const silentRefresh = useCallback(async () => {
        const isCurrent = startRequest();
        try {
            const data = await getCosts(year, month, { skipErrorToast: true });
            if (isCurrent()) setCosts(data);
        } catch (error) {
            if (isCurrent() && getApiErrorStatus(error) === 404) setCosts([]);
        }
    }, [year, month, startRequest]);

    useDataInvalidation("costs", silentRefresh);

    const remove = async (id: number, onUpdate: (s: MoneySummary) => void) => {
        const response = await deleteCost(id);
        setCosts((prev) => prev.filter((c) => c.id !== id));
        onUpdate(response.moneySummary);
    };

    const edit = async (id: number, data: UpdateCostInput, onUpdate: (s: MoneySummary) => void) => {
        const response = await updateCost(id, data);
        const { moneySummary, ...updated } = response;
        const cost: Cost = {
            ...updated,
            referenceYear: year,
            referenceMonth: month,
            pendingReimbursement: updated.pendingReimbursement ?? pendingOf(updated.shares)
        };
        setCosts((prev) => prev.map((c) => (c.id === id ? cost : c)));
        onUpdate(moneySummary);
    };

    const toggle = async (cost: Cost, field: "paid" | "recurrent", onUpdate: (s: MoneySummary) => void) => {
        const next = !cost[field];
        setCosts((prev) => prev.map((c) => (c.id === cost.id ? { ...c, [field]: next } : c)));
        try {
            await edit(cost.id, {
                costDescriptionId: cost.costDescriptionId,
                calculationType: cost.calculationType,
                amount: cost.amount ?? 0,
                percentage: cost.calculationType === "FIXED" ? 0 : cost.percentage ?? 0,
                recurrent: field === "recurrent" ? next : cost.recurrent,
                paid: field === "paid" ? next : cost.paid,
                paymentDate: cost.paymentDate,
                shares: null,
            }, onUpdate);
        } catch (error) {
            setCosts((prev) => prev.map((c) => (c.id === cost.id ? { ...c, [field]: cost[field] } : c)));
            throw error;
        }
    };

    return { costs, loading, remove, edit, toggle, refresh: fetchCosts };
}
