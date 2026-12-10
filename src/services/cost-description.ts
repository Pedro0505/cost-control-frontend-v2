import { api } from "@/services/http";
import { CostDescription, CostDescriptionInput } from "@/types/cost-description";

export const costDescriptionService = {
    async list(search?: string): Promise<CostDescription[]> {
        const { data } = await api.get<CostDescription[]>("/cost-description", {
            params: search ? { search } : undefined
        });
        return data;
    },

    async create(input: CostDescriptionInput): Promise<CostDescription> {
        const { data } = await api.post<CostDescription>("/cost-description", input);
        return data;
    },

    async rename(id: number, input: CostDescriptionInput): Promise<CostDescription> {
        const { data } = await api.put<CostDescription>("/cost-description", input, {
            params: { id },
            skipErrorToast: true
        });
        return data;
    },

    async remove(id: number): Promise<void> {
        await api.delete("/cost-description", { params: { id } });
    }
};
