import { api } from "@/services/http";
import { AnalyticsPeriod } from "@/types/cost-analytics";
import { CategoryPeriodAnalytics, CostCategory, CostCategoryInput } from "@/types/cost-category";
import { CostDescription } from "@/types/cost-description";

export const costCategoryService = {
    async list(): Promise<CostCategory[]> {
        const { data } = await api.get<CostCategory[]>("/cost-category");
        return data;
    },

    async create(input: CostCategoryInput): Promise<CostCategory> {
        const { data } = await api.post<CostCategory>("/cost-category", input);
        return data;
    },

    async rename(id: number, input: CostCategoryInput): Promise<CostCategory> {
        const { data } = await api.put<CostCategory>("/cost-category", input, {
            params: { id },
            skipErrorToast: true
        });
        return data;
    },

    async remove(id: number): Promise<void> {
        await api.delete("/cost-category", { params: { id } });
    },

    async assignToDescription(descriptionId: number, costCategoryId: number | null): Promise<CostDescription> {
        const { data } = await api.put<CostDescription>(
            "/cost-description/category",
            { costCategoryId },
            { params: { id: descriptionId } }
        );
        return data;
    },

    async analytics({ start, end }: AnalyticsPeriod): Promise<CategoryPeriodAnalytics> {
        const { data } = await api.get<CategoryPeriodAnalytics>("/cost-category/analytics", {
            params: { startYear: start.year, startMonth: start.month, endYear: end.year, endMonth: end.month },
            skipErrorToast: true
        });
        return data;
    }
};
