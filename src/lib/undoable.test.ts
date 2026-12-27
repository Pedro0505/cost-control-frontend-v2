import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type ToastOptions = { action: { onClick: () => void } };
const toastMock = vi.fn<(message: string, options: ToastOptions) => string>(() => "toast-id");
const dismiss = vi.fn();

vi.mock("sonner", () => ({
    toast: Object.assign((message: string, options: ToastOptions) => toastMock(message, options), { dismiss: (id: string) => dismiss(id) })
}));

const { runUndoable, hasPendingUndoable, UNDO_WINDOW_MS } = await import("@/lib/undoable");

const clickUndo = () => toastMock.mock.calls.at(-1)![1].action.onClick();

describe("runUndoable", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        toastMock.mockClear();
        dismiss.mockClear();
    });

    afterEach(() => vi.useRealTimers());

    it("confirma a ação quando o prazo termina sem desfazer", async () => {
        const commit = vi.fn().mockResolvedValue(undefined);
        const undo = vi.fn();
        runUndoable({ message: "Gasto excluído", commit, undo });

        expect(hasPendingUndoable()).toBe(true);
        await vi.advanceTimersByTimeAsync(UNDO_WINDOW_MS);

        expect(commit).toHaveBeenCalledOnce();
        expect(undo).not.toHaveBeenCalled();
        expect(dismiss).toHaveBeenCalledWith("toast-id");
        expect(hasPendingUndoable()).toBe(false);
    });

    it("não confirma depois de desfazer", async () => {
        const commit = vi.fn().mockResolvedValue(undefined);
        const undo = vi.fn();
        runUndoable({ message: "Gasto excluído", commit, undo });

        clickUndo();
        clickUndo();
        await vi.advanceTimersByTimeAsync(UNDO_WINDOW_MS);

        expect(undo).toHaveBeenCalledOnce();
        expect(commit).not.toHaveBeenCalled();
        expect(hasPendingUndoable()).toBe(false);
    });

    it("restaura quando a confirmação falha", async () => {
        const commit = vi.fn().mockRejectedValue(new Error("falhou"));
        const undo = vi.fn();
        runUndoable({ message: "Gasto excluído", commit, undo });

        await vi.advanceTimersByTimeAsync(UNDO_WINDOW_MS);

        expect(undo).toHaveBeenCalledOnce();
    });
});
