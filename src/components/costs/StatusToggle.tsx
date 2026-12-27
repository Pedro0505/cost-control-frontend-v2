import { CheckCircle2, Circle, Loader2, Repeat } from "lucide-react";

export type ToggleField = "paid" | "recurrent";

const toggleStyles: Record<ToggleField, { on: string; off: string; OnIcon: typeof Circle; OffIcon: typeof Circle; label: (on: boolean) => string }> = {
    paid: {
        on: "border-green-200 bg-green-50 text-green-700 hover:bg-green-100 dark:border-green-500/30 dark:bg-green-500/15 dark:text-green-300 dark:hover:bg-green-500/25",
        off: "border-dashed text-muted-foreground hover:border-green-300 hover:text-green-700 dark:hover:border-green-500/40 dark:hover:text-green-300",
        OnIcon: CheckCircle2,
        OffIcon: Circle,
        label: (on) => (on ? "Marcar como não pago" : "Marcar como pago"),
    },
    recurrent: {
        on: "border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300 dark:hover:bg-sky-500/25",
        off: "border-dashed text-muted-foreground hover:border-sky-300 hover:text-sky-700 dark:hover:border-sky-500/40 dark:hover:text-sky-300",
        OnIcon: Repeat,
        OffIcon: Repeat,
        label: (on) => (on ? "Marcar como não recorrente" : "Marcar como recorrente"),
    },
};

export function StatusToggle({ field, checked, pending, onToggle }: { field: ToggleField; checked: boolean; pending: boolean; onToggle: () => void }) {
    const style = toggleStyles[field];
    const Icon = pending ? Loader2 : checked ? style.OnIcon : style.OffIcon;
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={style.label(checked)}
            title={style.label(checked)}
            disabled={pending}
            onClick={onToggle}
            className={`inline-flex min-w-[64px] items-center justify-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait disabled:opacity-70 ${checked ? style.on : style.off}`}
        >
            <Icon className={`h-3.5 w-3.5 ${pending ? "animate-spin" : ""} ${!checked && field === "recurrent" ? "opacity-50" : ""}`} />
            {checked ? "Sim" : "Não"}
        </button>
    );
}
