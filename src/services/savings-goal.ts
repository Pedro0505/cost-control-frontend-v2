import { api } from "@/services/http";
import { SavingsGoal, SavingsGoalDeposit, SavingsGoalDepositInput, SavingsGoalInput } from "@/types/savings-goal";

const GOALS = "/savings-goals";

export const savingsGoalService = {
    list: async (): Promise<SavingsGoal[]> => (await api.get<SavingsGoal[]>(GOALS)).data,
    create: async (input: SavingsGoalInput): Promise<SavingsGoal> =>
        (await api.post<SavingsGoal>(GOALS, input, { skipErrorToast: true })).data,
    update: async (id: number, input: SavingsGoalInput): Promise<SavingsGoal> =>
        (await api.put<SavingsGoal>(`${GOALS}/${id}`, input, { skipErrorToast: true })).data,
    remove: async (id: number): Promise<void> => {
        await api.delete(`${GOALS}/${id}`);
    },
    deposits: async (id: number): Promise<SavingsGoalDeposit[]> =>
        (await api.get<SavingsGoalDeposit[]>(`${GOALS}/${id}/deposits`)).data,
    addDeposit: async (id: number, input: SavingsGoalDepositInput): Promise<SavingsGoal> =>
        (await api.post<SavingsGoal>(`${GOALS}/${id}/deposits`, input, { skipErrorToast: true })).data,
    removeDeposit: async (id: number, depositId: number): Promise<SavingsGoal> =>
        (await api.delete<SavingsGoal>(`${GOALS}/${id}/deposits/${depositId}`)).data
};
