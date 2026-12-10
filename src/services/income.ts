import { api } from "@/services/http";
import { CreateIncomeInput, Income, IncomePageResponse, UpdateIncomeInput } from "@/types/income";

export async function createIncome(input: CreateIncomeInput): Promise<void> {
    await api.post("/incomes", input, { skipErrorToast: true });
}

export async function getIncomes(page: number, size: number): Promise<IncomePageResponse> {
    const { data } = await api.get<IncomePageResponse>(`/incomes`, {
        params: { page, size }
    });
    return data;
}

export async function getIncomeById(id: number): Promise<Income> {
    const { data } = await api.get<Income>(`/incomes/${id}`);
    return data;
}

export async function updateIncome(id: number, input: UpdateIncomeInput): Promise<Income> {
    const { data } = await api.put<Income>(`/incomes/${id}`, input, { skipErrorToast: true });
    return data;
}

export async function deleteIncome(id: number): Promise<void> {
    await api.delete(`/incomes/${id}`);
}
