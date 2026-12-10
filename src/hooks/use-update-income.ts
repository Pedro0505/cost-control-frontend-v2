import { useState } from "react";
import { toast } from "sonner";
import { UpdateIncomeInput } from "@/types/income";
import { updateIncome } from "@/services/income";
import { invalidateData } from "@/lib/data-invalidation";

export function useUpdateIncome() {
    const [loading, setLoading] = useState(false);

    const execute = async (id: number, data: UpdateIncomeInput) => {
        setLoading(true);
        try {
            const response = await updateIncome(id, data);
            toast.success("Renda atualizada com sucesso");
            invalidateData("incomes", "costs", "financial-balance", "periods");
            return response;
        } finally {
            setLoading(false);
        }
    };

    return { execute, loading };
}
