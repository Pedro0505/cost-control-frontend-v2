import { api } from "@/services/http";
import { CostShare, CostShareRefundInput, Receivables } from "@/types/cost-share";

export const costShareService = {
    async receivables(year: number, month: number, options: { skipErrorToast?: boolean } = {}): Promise<Receivables> {
        const { data } = await api.get<Receivables>("/cost-share/receivables", {
            params: { year, month },
            skipErrorToast: options.skipErrorToast
        });
        return data;
    },

    async addRefund(shareId: number, input: CostShareRefundInput): Promise<CostShare> {
        const { data } = await api.post<CostShare>("/cost-share/refunds", input, { params: { shareId } });
        return data;
    },

    async removeRefund(id: number): Promise<CostShare> {
        const { data } = await api.delete<CostShare>("/cost-share/refunds", { params: { id } });
        return data;
    }
};
