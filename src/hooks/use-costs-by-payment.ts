import { useCallback, useEffect, useState } from "react";
import { getCostsByPayment, updateCost } from "@/services/cost";
import { Cost } from "@/types/cost";
import { useLatestRequest } from "@/lib/latest-request";
import { invalidateData, useDataInvalidation } from "@/lib/data-invalidation";
import { getApiErrorStatus } from "@/utils/error-handler";

export function useCostsByPayment(year: number, month: number) {
    const [costs, setCosts] = useState<Cost[]>([]);
    const [loading, setLoading] = useState(false);
    const startRequest = useLatestRequest();

    const fetchCosts = useCallback(async () => {
        const isCurrent = startRequest();
        setLoading(true);
        try {
            const data = await getCostsByPayment(year, month);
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
            const data = await getCostsByPayment(year, month, { skipErrorToast: true });
            if (isCurrent()) setCosts(data);
        } catch (error) {
            if (isCurrent() && getApiErrorStatus(error) === 404) setCosts([]);
        }
    }, [year, month, startRequest]);

    useDataInvalidation("costs", silentRefresh);

    const togglePaid = async (cost: Cost) => {
        const paid = !cost.paid;
        setCosts(prev => prev.map(c => (c.id === cost.id ? { ...c, paid } : c)));
        try {
            await updateCost(cost.id, {
                costDescriptionId: cost.costDescriptionId,
                calculationType: cost.calculationType,
                amount: cost.amount ?? 0,
                percentage: cost.calculationType === "FIXED" ? 0 : cost.percentage ?? 0,
                recurrent: cost.recurrent,
                paid,
                paymentDate: cost.paymentDate,
                shares: null,
            });
        } catch (error) {
            setCosts(prev => prev.map(c => (c.id === cost.id ? { ...c, paid: cost.paid } : c)));
            throw error;
        }
        invalidateData("costs", "financial-balance");
    };

    return { costs, loading, togglePaid, refresh: fetchCosts };
}
