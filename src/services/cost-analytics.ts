import { api } from "@/services/http";
import {
    AnalyticsPeriod,
    CategoryBreakdown,
    CategoryComparison,
    CategoryEvolution,
    CategoryHistory,
    YearMonth
} from "@/types/cost-analytics";

const periodParams = (period: AnalyticsPeriod) => ({
    startYear: period.start.year,
    startMonth: period.start.month,
    endYear: period.end.year,
    endMonth: period.end.month
});

export const costAnalyticsService = {
    async byCategory({ year, month }: YearMonth): Promise<CategoryBreakdown> {
        const { data } = await api.get<CategoryBreakdown>("/cost-analytics/by-category", {
            params: { year, month },
            skipErrorToast: true
        });
        return data;
    },

    async evolution(period: AnalyticsPeriod, top: number): Promise<CategoryEvolution> {
        const { data } = await api.get<CategoryEvolution>("/cost-analytics/evolution", {
            params: { ...periodParams(period), top },
            skipErrorToast: true
        });
        return data;
    },

    async comparison(current: YearMonth, base?: YearMonth | null): Promise<CategoryComparison> {
        const { data } = await api.get<CategoryComparison>("/cost-analytics/comparison", {
            params: {
                year: current.year,
                month: current.month,
                ...(base ? { baseYear: base.year, baseMonth: base.month } : {})
            },
            skipErrorToast: true
        });
        return data;
    },

    async categoryHistory(costDescriptionId: number, period: AnalyticsPeriod): Promise<CategoryHistory> {
        const { data } = await api.get<CategoryHistory>(`/cost-analytics/category/${costDescriptionId}/history`, {
            params: periodParams(period),
            skipErrorToast: true
        });
        return data;
    }
};
