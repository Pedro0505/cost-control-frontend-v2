import { api } from "@/services/http";
import { BusinessDaysResponse } from "@/types/business-days";

export async function getPjIncomeBusinessDaysSuggestion(referenceDate?: string): Promise<BusinessDaysResponse> {
    const { data } = await api.get<BusinessDaysResponse>("/business-days/pj-income-suggestion", {
        params: referenceDate ? { referenceDate } : undefined,
        skipErrorToast: true
    });
    return data;
}

export async function getBusinessDaysByMonth(year: number, month: number): Promise<BusinessDaysResponse> {
    const { data } = await api.get<BusinessDaysResponse>(`/business-days/${year}/${month}`);
    return data;
}
