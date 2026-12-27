import { ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { Checkbox } from "@/shadcn/ui/checkbox";
import { Input } from "@/shadcn/ui/input";
import { Label } from "@/shadcn/ui/label";
import { Frequency } from "@/utils/clt-pj-comparison";
import { sanitizeDecimalInput } from "@/utils/form-utils";
import { OverrideValue } from "@/components/simulator/simulator-state";
import { cn } from "@/lib/utils";

export const selectClass =
    "h-9 rounded-md border border-input bg-transparent px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring dark:bg-background";

export function DecimalInput({ value, onChange, className, ...rest }: {
    value: string;
    onChange: (value: string) => void;
    className?: string;
    id?: string;
    placeholder?: string;
    disabled?: boolean;
    "aria-label"?: string;
}) {
    return (
        <Input
            {...rest}
            inputMode="decimal"
            className={cn("tabular-nums", className)}
            value={value}
            onChange={e => onChange(sanitizeDecimalInput(e.target.value))}
        />
    );
}

export function FrequencySelect({ value, onChange, label }: { value: Frequency; onChange: (value: Frequency) => void; label: string }) {
    return (
        <select aria-label={label} className={selectClass} value={value} onChange={e => onChange(e.target.value as Frequency)}>
            <option value="monthly">por mês</option>
            <option value="annual">por ano</option>
        </select>
    );
}

export function Field({ id, label, hint, children }: { id: string; label: string; hint?: ReactNode; children: ReactNode }) {
    return (
        <div className="space-y-1.5">
            <Label htmlFor={id}>{label}</Label>
            {children}
            {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
    );
}

export function OverrideField({ id, label, suffix, computed, value, onChange }: {
    id: string;
    label: string;
    suffix?: string;
    computed: string;
    value: OverrideValue;
    onChange: (value: OverrideValue) => void;
}) {
    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
                <Label htmlFor={id}>{label}</Label>
                <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Checkbox
                        checked={value.manual}
                        onCheckedChange={checked => onChange({ ...value, manual: !!checked })}
                        aria-label={`Informar ${label.toLowerCase()} manualmente`}
                    />
                    Informar
                </label>
            </div>
            <div className="relative">
                <DecimalInput
                    id={id}
                    disabled={!value.manual}
                    placeholder={computed}
                    value={value.manual ? value.value : ""}
                    onChange={next => onChange({ manual: true, value: next })}
                    className={suffix ? "pr-8" : undefined}
                />
                {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">{suffix}</span>}
            </div>
            {!value.manual && <p className="text-xs text-muted-foreground">Automático: {computed}</p>}
        </div>
    );
}

export function ListSection({ title, description, onAdd, addLabel, empty, children }: {
    title: string;
    description?: string;
    onAdd: () => void;
    addLabel: string;
    empty: boolean;
    children: ReactNode;
}) {
    return (
        <div className="space-y-2">
            <div className="flex items-end justify-between gap-2">
                <div>
                    <h3 className="text-sm font-semibold">{title}</h3>
                    {description && <p className="text-xs text-muted-foreground">{description}</p>}
                </div>
                <Button type="button" size="sm" variant="outline" className="h-8 gap-1" onClick={onAdd}>
                    <Plus className="h-3.5 w-3.5" /> {addLabel}
                </Button>
            </div>
            {empty ? <p className="rounded-lg border border-dashed px-3 py-3 text-center text-xs text-muted-foreground">Nada anotado ainda.</p> : children}
        </div>
    );
}

export function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
    return (
        <Button type="button" size="icon" variant="ghost" className="h-9 w-9 shrink-0" aria-label={label} title={label} onClick={onClick}>
            <Trash2 className="h-4 w-4 text-red-500 dark:text-red-400" />
        </Button>
    );
}
