"use client";

import { useQuery } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";
import { queryKeys } from "@/lib/query-keys";
import { savingsGoalService } from "@/services/savings-goal";
import { SavingsGoal, SavingsGoalDepositInput, SavingsGoalInput } from "@/types/savings-goal";

const replaceGoal = (goal: SavingsGoal) => {
    const client = getQueryClient();
    client.setQueryData<SavingsGoal[]>(queryKeys.savingsGoals, (goals = []) =>
        goals.some(g => g.id === goal.id) ? goals.map(g => (g.id === goal.id ? goal : g)) : [...goals, goal]
    );
    client.invalidateQueries({ queryKey: queryKeys.savingsGoals });
};

export function useSavingsGoals() {
    const query = useQuery({ queryKey: queryKeys.savingsGoals, queryFn: savingsGoalService.list });

    const create = async (input: SavingsGoalInput) => replaceGoal(await savingsGoalService.create(input));

    const update = async (id: number, input: SavingsGoalInput) => replaceGoal(await savingsGoalService.update(id, input));

    const remove = async (id: number) => {
        await savingsGoalService.remove(id);
        getQueryClient().setQueryData<SavingsGoal[]>(queryKeys.savingsGoals, (goals = []) => goals.filter(g => g.id !== id));
    };

    const move = async (id: number, input: SavingsGoalDepositInput) =>
        replaceGoal(await savingsGoalService.addDeposit(id, input));

    const removeDeposit = async (id: number, depositId: number) =>
        replaceGoal(await savingsGoalService.removeDeposit(id, depositId));

    return {
        goals: query.data ?? [],
        loading: query.isPending,
        create,
        update,
        remove,
        move,
        removeDeposit
    };
}

export function useSavingsGoalDeposits(id: number, enabled: boolean) {
    const query = useQuery({
        queryKey: queryKeys.savingsGoalDeposits(id),
        queryFn: () => savingsGoalService.deposits(id),
        enabled
    });
    return { deposits: query.data ?? [], loading: query.isFetching };
}
