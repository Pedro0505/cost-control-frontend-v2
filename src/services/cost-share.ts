import { api } from "@/services/http";
import { CostShare, Receivables } from "@/types/cost-share";

export const costShareService = {
    async receivables(year: number, month: number, options: { skipErrorToast?: boolean } = {}): Promise<Receivables> {
        const { data } = await api.get<Receivables>("/cost-share/receivables", {
            params: { year, month },
            skipErrorToast: options.skipErrorToast
        });
        return data;
    },

    async setReimbursed(shareId: number, reimbursed: boolean): Promise<CostShare> {
        const { data } = await api.patch<CostShare>("/cost-share/reimbursed", null, {
            params: { id: shareId, reimbursed }
        });
        return data;
    }
};
