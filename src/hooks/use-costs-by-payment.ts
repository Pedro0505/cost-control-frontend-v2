import { useCallback, useEffect, useState } from "react";
import { getCostsByPayment, updateCost } from "@/services/cost";
import { Cost } from "@/types/cost";
import { invalidateData, useDataInvalidation } from "@/lib/data-invalidation";
import { getApiErrorStatus } from "@/utils/error-handler";

export function useCostsByPayment(year: number, month: number) {
    const [costs, setCosts] = useState<Cost[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchCosts = useCallback(async () => {
        setLoading(true);
        try {
            setCosts(await getCostsByPayment(year, month));
        } finally {
            setLoading(false);
        }
    }, [year, month]);

    useEffect(() => {
        fetchCosts();
    }, [fetchCosts]);

    const silentRefresh = useCallback(async () => {
        try {
            setCosts(await getCostsByPayment(year, month, { skipErrorToast: true }));
        } catch (error) {
            if (getApiErrorStatus(error) === 404) setCosts([]);
        }
    }, [year, month]);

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
