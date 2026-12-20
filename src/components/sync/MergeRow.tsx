import { Check, Monitor, Smartphone } from "lucide-react";
import { FieldChange, MergeChoice, MergeEntry, MergeField } from "@/types/sync";
import { isPending } from "@/utils/sync-merge";

interface ItemView {
    title: string;
    value?: string;
    details?: string[];
}

interface Props<T> {
    entry: MergeEntry<T>;
    label: string;
    note?: string;
    disabled?: boolean;
    view: (item: T) => ItemView;
    onChoose: (id: string, choice: MergeChoice) => void;
}

const sides = [
    { side: "computer", label: "Computador", icon: Monitor },
    { side: "phone", label: "Celular", icon: Smartphone }
] as const;

const fieldValue = (field: MergeField, change: FieldChange, side: "computer" | "phone") => {
    const value = side === "computer" ? change.from : change.to;
    return change.label === field.label ? value : `${change.label}: ${value}`;
};

function FieldPicker({ field, disabled, onChoose }: { field: MergeField; disabled?: boolean; onChoose: (id: string, choice: MergeChoice) => void }) {
    return (
        <div className="space-y-1">
            <span className="flex items-center gap-2 text-xs font-medium">
                {field.label}
                {!field.choice && <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">Escolha</span>}
            </span>
            <div role="radiogroup" aria-label={field.label} className="grid grid-cols-2 gap-2">
                {sides.map(({ side, label: sideLabel, icon: Icon }) => {
                    const selected = field.choice === side;
                    return (
                        <button
                            key={side}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            aria-label={`${field.label}: ${sideLabel}`}
                            disabled={disabled}
                            onClick={() => onChoose(field.id, side)}
                            className={`min-w-0 rounded-md border px-2.5 py-1.5 text-left text-sm transition-colors disabled:opacity-60 ${selected
                                ? "border-green-500 bg-green-50 dark:border-green-500/50 dark:bg-green-500/10"
                                : "hover:border-primary/40"}`}
                        >
                            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Icon className="h-3 w-3" /> {sideLabel}
                                {selected && <Check className="ml-auto h-3 w-3 text-foreground" />}
                            </span>
                            {field.changes.map(change => (
                                <span key={change.label} className="block break-words font-medium">{fieldValue(field, change, side)}</span>
                            ))}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

export function MergeRow<T>({ entry, label, note, disabled, view, onChoose }: Props<T>) {
    const changedLabels = entry.changes.map(change => change.label);
    const mixing = entry.choice === "fields" && entry.fields !== undefined;

    return (
        <li className="space-y-2 py-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                <span className="text-sm font-medium">{label}</span>
                {isPending(entry) && (
                    <span className="rounded-md bg-amber-100 px-2 py-0.5 font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
                        {mixing ? "Escolha cada campo" : "Escolha um lado"}
                    </span>
                )}
                {changedLabels.length > 0 && <span className="text-muted-foreground">Diferença em: {changedLabels.join(", ")}</span>}
                {note && <span className="text-muted-foreground">{note}</span>}
            </div>
            <div role="radiogroup" aria-label={label} className="grid grid-cols-2 gap-2">
                {sides.map(({ side, label: sideLabel, icon: Icon }) => {
                    const item = entry[side];
                    const selected = entry.choice === side || entry.choice === "both";
                    const shown = item === undefined ? undefined : view(item);
                    return (
                        <button
                            key={side}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            disabled={disabled}
                            onClick={() => onChoose(entry.id, side)}
                            className={`min-w-0 rounded-lg border px-3 py-2 text-left transition-colors disabled:opacity-60 ${selected
                                ? item === undefined
                                    ? "border-red-400 bg-red-50 dark:border-red-500/50 dark:bg-red-500/10"
                                    : "border-green-500 bg-green-50 dark:border-green-500/50 dark:bg-green-500/10"
                                : "hover:border-primary/40"}`}
                        >
                            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Icon className="h-3.5 w-3.5" /> {sideLabel}
                                {selected && <Check className="ml-auto h-3.5 w-3.5 text-foreground" />}
                            </span>
                            {shown ? (
                                <>
                                    <span className="mt-1 flex flex-wrap items-baseline justify-between gap-x-2">
                                        <span className="min-w-0 break-words text-sm font-medium">{shown.title}</span>
                                        {shown.value && <span className="text-sm font-medium tabular-nums">{shown.value}</span>}
                                    </span>
                                    {shown.details && shown.details.length > 0 && <span className="block text-xs text-muted-foreground">{shown.details.join(" · ")}</span>}
                                </>
                            ) : (
                                <span className="mt-1 block text-sm text-muted-foreground">{selected ? "Não tem: vai sair dos dois" : "Não tem este item"}</span>
                            )}
                        </button>
                    );
                })}
            </div>
            {mixing && (
                <div className="space-y-2 rounded-lg border border-dashed p-3">
                    {entry.fields!.map(field => <FieldPicker key={field.id} field={field} disabled={disabled} onChoose={onChoose} />)}
                </div>
            )}
            <div className="flex flex-wrap gap-x-4 gap-y-1">
                {entry.fields && (
                    <button
                        type="button"
                        aria-pressed={mixing}
                        disabled={disabled}
                        onClick={() => onChoose(entry.id, "fields")}
                        className={`text-xs underline-offset-2 hover:underline disabled:opacity-60 ${mixing ? "font-medium text-green-700 dark:text-green-400" : "text-muted-foreground hover:text-foreground"}`}
                    >
                        {mixing ? "Combinando campos dos dois lados" : "Combinar campos dos dois lados"}
                    </button>
                )}
                {entry.allowBoth && (
                    <button
                        type="button"
                        aria-pressed={entry.choice === "both"}
                        disabled={disabled}
                        onClick={() => onChoose(entry.id, "both")}
                        className={`text-xs underline-offset-2 hover:underline disabled:opacity-60 ${entry.choice === "both" ? "font-medium text-green-700 dark:text-green-400" : "text-muted-foreground hover:text-foreground"}`}
                    >
                        {entry.choice === "both" ? "Ficando com os dois itens" : "São itens diferentes: ficar com os dois"}
                    </button>
                )}
            </div>
        </li>
    );
}
