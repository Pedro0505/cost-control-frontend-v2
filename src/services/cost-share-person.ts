import { api } from "@/services/http";
import { CostSharePerson, CostSharePersonInput } from "@/types/cost-share";

export const costSharePersonService = {
    async list(search?: string): Promise<CostSharePerson[]> {
        const { data } = await api.get<CostSharePerson[]>("/cost-share-person", {
            params: search ? { search } : undefined
        });
        return data;
    },

    async create(input: CostSharePersonInput): Promise<CostSharePerson> {
        const { data } = await api.post<CostSharePerson>("/cost-share-person", input);
        return data;
    },

    async rename(id: number, input: CostSharePersonInput): Promise<CostSharePerson> {
        const { data } = await api.put<CostSharePerson>("/cost-share-person", input, {
            params: { id },
            skipErrorToast: true
        });
        return data;
    },

    async remove(id: number): Promise<void> {
        await api.delete("/cost-share-person", { params: { id } });
    }
};
