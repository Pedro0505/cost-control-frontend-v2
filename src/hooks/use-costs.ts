import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getCosts, deleteCost, deleteInstallmentsFrom, updateCost } from "@/services/cost";
import { Cost, UpdateCostInput } from "@/types/cost";
import { MoneySummary } from "@/types/money-summary";
import { fetchOr, getQueryClient } from "@/lib/query-client";
import { queryKeys } from "@/lib/query-keys";
import { pendingOf } from "@/utils/cost-share-utils";
import { runUndoable } from "@/lib/undoable";
import { invalidateData } from "@/lib/data-invalidation";

const EMPTY: Cost[] = [];

export function useCosts(year: number, month: number) {
    const queryKey = queryKeys.costs(year, month);
    const query = useQuery({
        queryKey,
        queryFn: () => fetchOr<Cost[]>([], () => getCosts(year, month, { skipErrorToast: true })),
        placeholderData: keepPreviousData
    });

    const setCosts = (update: (costs: Cost[]) => Cost[]) =>
        getQueryClient().setQueryData<Cost[]>(queryKey, (costs = []) => update(costs));

    const remove = async (id: number, onUpdate: (s: MoneySummary) => void) => {
        const response = await deleteCost(id);
        setCosts(costs => costs.filter(c => c.id !== id));
        onUpdate(response.moneySummary);
    };

    const removeWithUndo = (cost: Cost, onUpdate: (s: MoneySummary) => void, onDeleted?: () => void, withFollowing = false) => {
        const index = (getQueryClient().getQueryData<Cost[]>(queryKey) ?? []).findIndex(c => c.id === cost.id);
        setCosts(costs => costs.filter(c => c.id !== cost.id));
        runUndoable({
            message: withFollowing ? "Parcelas excluídas" : "Gasto excluído",
            description: withFollowing ? `${cost.description}: esta e as próximas não pagas` : cost.description,
            commit: async () => {
                const response = withFollowing ? await deleteInstallmentsFrom(cost.id) : await deleteCost(cost.id);
                onUpdate(response.moneySummary);
                if (withFollowing) invalidateData("costs", "financial-balance", "periods");
                else invalidateData("costs");
                onDeleted?.();
            },
            undo: () => setCosts(costs => {
                if (costs.some(c => c.id === cost.id)) return costs;
                const next = [...costs];
                next.splice(index < 0 ? next.length : Math.min(index, next.length), 0, cost);
                return next;
            })
        });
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
        setCosts(costs => costs.map(c => (c.id === id ? cost : c)));
        onUpdate(moneySummary);
    };

    const toggle = async (cost: Cost, field: "paid" | "recurrent", onUpdate: (s: MoneySummary) => void) => {
        const next = !cost[field];
        setCosts(costs => costs.map(c => (c.id === cost.id ? { ...c, [field]: next } : c)));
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
            setCosts(costs => costs.map(c => (c.id === cost.id ? { ...c, [field]: cost[field] } : c)));
            throw error;
        }
    };

    const refresh = async () => {
        await query.refetch();
    };

    return { costs: query.data ?? EMPTY, loading: query.isFetching, remove, removeWithUndo, edit, toggle, refresh };
}
