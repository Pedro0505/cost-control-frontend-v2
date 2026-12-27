import { toast } from "sonner";

export const UNDO_WINDOW_MS = 6000;

type UndoableAction = {
    message: string;
    description?: string;
    commit: () => Promise<void>;
    undo: () => void;
};

const pending = new Set<symbol>();
let guardInstalled = false;

function installUnloadGuard() {
    if (guardInstalled || typeof window === "undefined") return;
    guardInstalled = true;
    window.addEventListener("beforeunload", (event) => {
        if (pending.size > 0) event.preventDefault();
    });
}

export function hasPendingUndoable() {
    return pending.size > 0;
}

export function runUndoable({ message, description, commit, undo }: UndoableAction) {
    installUnloadGuard();
    const key = Symbol(message);
    pending.add(key);
    let settled = false;

    const settle = () => {
        if (settled) return false;
        settled = true;
        pending.delete(key);
        return true;
    };

    const timer = setTimeout(async () => {
        if (!settle()) return;
        toast.dismiss(toastId);
        try {
            await commit();
        } catch {
            undo();
        }
    }, UNDO_WINDOW_MS);

    const toastId = toast(message, {
        description,
        duration: UNDO_WINDOW_MS,
        action: {
            label: "Desfazer",
            onClick: () => {
                if (!settle()) return;
                clearTimeout(timer);
                undo();
            }
        }
    });
}
