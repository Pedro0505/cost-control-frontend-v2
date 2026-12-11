import { useCallback, useState } from "react";
import { CostShare } from "@/types/cost-share";
import { AmountMode, newShareRow, rowsFromShares, ShareRow } from "@/utils/cost-share-utils";

export function useCostSharesForm() {
    const [rows, setRows] = useState<ShareRow[]>([]);
    const [mode, setMode] = useState<AmountMode>("TOTAL");
    const [open, setOpen] = useState(false);

    const add = useCallback(() => {
        setRows(prev => [...prev, newShareRow()]);
        setOpen(true);
    }, []);

    const update = useCallback((key: string, patch: Partial<Omit<ShareRow, "key">>) => {
        setRows(prev => prev.map(row => (row.key === key ? { ...row, ...patch } : row)));
    }, []);

    const remove = useCallback((key: string) => {
        setRows(prev => prev.filter(row => row.key !== key));
    }, []);

    const reset = useCallback((shares?: CostShare[]) => {
        const next = rowsFromShares(shares);
        setRows(next);
        setMode("TOTAL");
        setOpen(next.length > 0);
    }, []);

    return { rows, mode, setMode, open, setOpen, add, update, remove, reset };
}

export type CostSharesForm = ReturnType<typeof useCostSharesForm>;
