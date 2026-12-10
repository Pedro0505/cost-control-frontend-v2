import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { contractService } from "@/services/contract";
import { DeletedContractConflict, DeletedDataAction, SaveContractRequest } from "@/types/contract";
import { getApiErrorMessage, getDeletedContractConflict } from "@/utils/error-handler";
import { invalidateData } from "@/lib/data-invalidation";

interface PendingConflict {
    request: SaveContractRequest;
    data: DeletedContractConflict;
}

const onSaved = (request: SaveContractRequest) => {
    toast.success(request.id != null ? "Contrato atualizado com sucesso" : "Contrato cadastrado com sucesso");
    invalidateData("contracts", "incomes", "costs", "financial-balance", "periods");
};

export function useSaveContract() {
    const [saving, setSaving] = useState(false);
    const [conflict, setConflict] = useState<PendingConflict | null>(null);
    const [resolvingAction, setResolvingAction] = useState<DeletedDataAction | null>(null);
    const [conflictError, setConflictError] = useState<string | null>(null);
    const resolverRef = useRef<((saved: boolean) => void) | null>(null);

    const settle = (saved: boolean) => {
        resolverRef.current?.(saved);
        resolverRef.current = null;
        setConflict(null);
        setConflictError(null);
    };

    const save = useCallback(async (request: SaveContractRequest): Promise<boolean> => {
        setSaving(true);
        try {
            await contractService.save(request, { skipErrorToast: true });
            onSaved(request);
            return true;
        } catch (error) {
            const conflictData = getDeletedContractConflict(error);
            if (!conflictData) throw error;
            return new Promise<boolean>((resolve) => {
                resolverRef.current = resolve;
                setConflictError(null);
                setConflict({ request, data: conflictData });
            });
        } finally {
            setSaving(false);
        }
    }, []);

    const resolveConflict = async (action: DeletedDataAction) => {
        if (!conflict) return;
        setResolvingAction(action);
        setConflictError(null);
        try {
            await contractService.save(conflict.request, { deletedDataAction: action, skipErrorToast: true });
            onSaved(conflict.request);
            settle(true);
        } catch (error) {
            const conflictData = getDeletedContractConflict(error);
            if (conflictData) {
                setConflict({ request: conflict.request, data: conflictData });
            } else {
                setConflictError(getApiErrorMessage(error));
            }
        } finally {
            setResolvingAction(null);
        }
    };

    const cancelConflict = () => {
        if (resolvingAction) return;
        settle(false);
    };

    return {
        save,
        saving,
        conflictDialog: {
            conflict: conflict?.data ?? null,
            contractKind: conflict?.request.kind ?? null,
            resolvingAction,
            error: conflictError,
            onResolve: resolveConflict,
            onCancel: cancelConflict
        }
    };
}
