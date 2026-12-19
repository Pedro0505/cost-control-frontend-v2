import { ArrowRight, Minus, PenLine, Plus } from "lucide-react";
import { FieldChange, ItemChangeKind } from "@/types/sync";

const markerStyles: Record<ItemChangeKind, string> = {
    added: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400",
    removed: "bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-400",
    changed: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
    same: "bg-slate-100 text-slate-500 dark:bg-slate-500/15 dark:text-slate-400"
};

const markerIcons: Record<ItemChangeKind, typeof Plus> = {
    added: Plus,
    removed: Minus,
    changed: PenLine,
    same: Minus
};

export const pastChangeKindLabels: Record<ItemChangeKind, string> = {
    added: "Entrou",
    removed: "Saiu",
    changed: "Mudou",
    same: "Ficou igual"
};

export const changeKindLabels: Record<ItemChangeKind, string> = {
    added: "Vai entrar",
    removed: "Vai sair",
    changed: "Vai mudar",
    same: "Continua igual"
};

interface Props {
    kind: ItemChangeKind;
    title: string;
    value?: string;
    details?: string[];
    changes?: FieldChange[];
    labels?: Record<ItemChangeKind, string>;
}

export function ChangeItem({ kind, title, value, details = [], changes = [], labels = changeKindLabels }: Props) {
    const Icon = markerIcons[kind];
    const muted = kind === "removed" || kind === "same";

    return (
        <li className="flex gap-3 py-2">
            <span
                className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${markerStyles[kind]}`}
                aria-label={labels[kind]}
                title={labels[kind]}
            >
                <Icon className="h-3 w-3" />
            </span>
            <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                    <span className={`truncate text-sm font-medium ${kind === "removed" ? "line-through text-muted-foreground" : muted ? "text-muted-foreground" : ""}`}>
                        {title}
                    </span>
                    {value && (
                        <span className={`shrink-0 text-sm tabular-nums ${kind === "removed" ? "line-through text-muted-foreground" : "font-medium"}`}>
                            {value}
                        </span>
                    )}
                </div>
                {details.length > 0 && <p className="text-xs text-muted-foreground">{details.join(" · ")}</p>}
                {changes.length > 0 && (
                    <ul className="mt-1 space-y-0.5">
                        {changes.map(change => (
                            <li key={change.label} className="flex flex-wrap items-center gap-x-1.5 text-xs">
                                <span className="text-muted-foreground">{change.label}:</span>
                                <span className="text-red-600 dark:text-red-400 line-through">{change.from}</span>
                                <ArrowRight className="h-3 w-3 text-muted-foreground" />
                                <span className="font-medium text-green-700 dark:text-green-400">{change.to}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </li>
    );
}
