import { useState } from "react";
import { toast } from "sonner";
import { deleteIncome } from "@/services/income";
import { invalidateData } from "@/lib/data-invalidation";

export function useDeleteIncome() {
    const [loading, setLoading] = useState(false);

    const execute = async (id: number) => {
        setLoading(true);
        try {
            await deleteIncome(id);
            toast.success("Renda excluída com sucesso");
            invalidateData("incomes", "costs", "financial-balance", "periods");
        } finally {
            setLoading(false);
        }
    };

    return { execute, loading };
}
