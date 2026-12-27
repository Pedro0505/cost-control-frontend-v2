import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getCostsByPayment, updateCost } from "@/services/cost";
import { Cost } from "@/types/cost";
import { invalidateData } from "@/lib/data-invalidation";
import { fetchOr, getQueryClient } from "@/lib/query-client";
import { queryKeys } from "@/lib/query-keys";

const EMPTY: Cost[] = [];

export function useCostsByPayment(year: number, month: number) {
    const queryKey = queryKeys.costsByPayment(year, month);
    const query = useQuery({
        queryKey,
        queryFn: () => fetchOr<Cost[]>([], () => getCostsByPayment(year, month, { skipErrorToast: true })),
        placeholderData: keepPreviousData
    });

    const setPaid = (id: number, paid: boolean) =>
        getQueryClient().setQueryData<Cost[]>(queryKey, (costs = []) => costs.map(c => (c.id === id ? { ...c, paid } : c)));

    const togglePaid = async (cost: Cost) => {
        const paid = !cost.paid;
        setPaid(cost.id, paid);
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
            setPaid(cost.id, cost.paid);
            throw error;
        }
        invalidateData("costs", "financial-balance");
    };

    const refresh = async () => {
        await query.refetch();
    };

    return { costs: query.data ?? EMPTY, loading: query.isFetching, togglePaid, refresh };
}
