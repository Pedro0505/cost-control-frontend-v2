import { useState } from "react";
import { exportCost } from "@/services/cost";
import { CostExportResult, ExportCostInput } from "@/types/cost-export";
import { invalidateData } from "@/lib/data-invalidation";

export function useExportCost() {
    const [loading, setLoading] = useState(false);

    const execute = async (input: ExportCostInput): Promise<CostExportResult> => {
        setLoading(true);
        try {
            const result = await exportCost(input);
            if (result.createdCount > 0) invalidateData("costs", "financial-balance");
            return result;
        } finally {
            setLoading(false);
        }
    };

    return { execute, loading };
}
