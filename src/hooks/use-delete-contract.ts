import { useState } from "react";
import { toast } from "sonner";
import { contractService } from "@/services/contract";
import { invalidateData } from "@/lib/data-invalidation";

export function useDeleteContract() {
    const [loading, setLoading] = useState(false);

    const execute = async (id: number) => {
        setLoading(true);
        try {
            await contractService.remove(id);
            toast.success("Contrato excluído com sucesso");
            invalidateData("contracts", "incomes", "costs", "financial-balance", "periods");
        } finally {
            setLoading(false);
        }
    };

    return { execute, loading };
}
