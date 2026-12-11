"use client";

import { ChevronDown, ChevronRight, Plus, Trash2, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shadcn/ui/button";
import { Input } from "@/shadcn/ui/input";
import { Label } from "@/shadcn/ui/label";
import { Checkbox } from "@/shadcn/ui/checkbox";
import { FieldError } from "@/components/forms/FieldError";
import { CostSharePersonCombobox } from "@/components/forms/CostSharePersonCombobox";
import { CostSharesForm } from "@/hooks/use-cost-shares-form";
import { AmountMode, convertAmountInput, CostAmounts, ShareValidation } from "@/utils/cost-share-utils";
import { formatBRL, fromCents } from "@/utils/currency-utils";
import { sanitizeDecimalInput } from "@/utils/form-utils";

type Props = {
    form: CostSharesForm;
    amounts: CostAmounts;
    validation: ShareValidation;
    amountInput: string;
    onAmountInputChange: (value: string) => void;
    allowOwnMode: boolean;
    totalHint?: string;
    apiError?: string;
    disabled?: boolean;
};

const peopleLabel = (count: number) => `${count} ${count === 1 ? "pessoa" : "pessoas"}`;

export function CostSharesSection({
    form,
    amounts,
    validation,
    amountInput,
    onAmountInputChange,
    allowOwnMode,
    totalHint,
    apiError,
    disabled
}: Props) {
    const { rows, mode, open, setOpen, setMode, add, update, remove } = form;

    const changeMode = (next: AmountMode) => {
        if (next === mode) return;
        onAmountInputChange(convertAmountInput(amountInput, rows, next));
        setMode(next);
    };

    const format = (cents: number | null) => (cents === null ? "—" : formatBRL(fromCents(cents)));
    const ownNegative = amounts.ownCents !== null && amounts.ownCents < 0;

    return (
        <div className="rounded-lg border">
            <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm font-medium hover:bg-muted/40 rounded-lg"
            >
                {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                <Users className="h-4 w-4 text-indigo-500" />
                <span>Dividir com outras pessoas</span>
                {rows.length > 0 && (
                    <span className="ml-auto text-xs font-normal text-muted-foreground">
                        {peopleLabel(rows.length)} · {formatBRL(fromCents(amounts.sharesCents))}
                    </span>
                )}
            </button>

            {open && (
                <div className="space-y-4 border-t px-4 py-4">
                    {allowOwnMode && (
                        <div className="space-y-2">
                            <p className="text-xs font-medium text-muted-foreground">O valor que você digitou é...</p>
                            <div className="inline-flex rounded-md border p-0.5" role="radiogroup" aria-label="Como informar o valor">
                                {([
                                    ["TOTAL", "O total pago"],
                                    ["OWN", "Só a minha parte"]
                                ] as [AmountMode, string][]).map(([value, label]) => (
                                    <button
                                        key={value}
                                        type="button"
                                        role="radio"
                                        aria-checked={mode === value}
                                        disabled={disabled}
                                        onClick={() => changeMode(value)}
                                        className={cn(
                                            "rounded px-3 py-1 text-sm transition-colors",
                                            mode === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
                                        )}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {mode === "TOTAL"
                                    ? "As partes das outras pessoas são deduzidas do total."
                                    : "O total do gasto será a sua parte somada às partes das outras pessoas."}
                            </p>
                        </div>
                    )}

                    {rows.length === 0 && (
                        <p className="text-sm text-muted-foreground">Nenhuma pessoa na divisão deste gasto.</p>
                    )}

                    {rows.map((row, index) => {
                        const errors = validation.rows[row.key] ?? {};
                        return (
                            <div key={row.key} className="grid grid-cols-12 items-start gap-3">
                                <div className="col-span-12 space-y-1 sm:col-span-6">
                                    {index === 0 && <Label className="text-xs">Pessoa</Label>}
                                    <CostSharePersonCombobox
                                        aria-label={`Pessoa ${index + 1}`}
                                        value={row.person}
                                        invalid={!!errors.person}
                                        disabled={disabled}
                                        onChange={(person) => update(row.key, { person })}
                                    />
                                    <FieldError message={errors.person} />
                                </div>
                                <div className="col-span-5 space-y-1 sm:col-span-3">
                                    {index === 0 && <Label className="text-xs">Valor (R$)</Label>}
                                    <Input
                                        type="text"
                                        inputMode="decimal"
                                        placeholder="0.00"
                                        aria-label={`Valor da pessoa ${index + 1}`}
                                        aria-invalid={!!errors.amount || undefined}
                                        disabled={disabled}
                                        value={row.amount}
                                        onChange={(e) => update(row.key, { amount: sanitizeDecimalInput(e.target.value) })}
                                    />
                                    <FieldError message={errors.amount} />
                                </div>
                                <div className={cn("col-span-5 flex items-center gap-2 sm:col-span-2", index === 0 ? "sm:pt-7 pt-2" : "pt-2")}>
                                    <Checkbox
                                        id={`${row.key}-reimbursed`}
                                        checked={row.reimbursed}
                                        disabled={disabled}
                                        onCheckedChange={(value) => update(row.key, { reimbursed: !!value })}
                                    />
                                    <Label htmlFor={`${row.key}-reimbursed`} className="cursor-pointer text-sm font-normal">Já devolveu</Label>
                                </div>
                                <div className={cn("col-span-2 flex justify-end sm:col-span-1", index === 0 && "sm:pt-5")}>
                                    <Button
                                        type="button"
                                        size="icon"
                                        variant="ghost"
                                        aria-label={`Remover pessoa ${index + 1}`}
                                        disabled={disabled}
                                        onClick={() => remove(row.key)}
                                    >
                                        <Trash2 className="h-4 w-4 text-red-500 dark:text-red-400" />
                                    </Button>
                                </div>
                            </div>
                        );
                    })}

                    <Button type="button" variant="outline" size="sm" className="gap-2" onClick={add} disabled={disabled}>
                        <Plus className="h-4 w-4" /> Adicionar pessoa
                    </Button>

                    <dl className="grid grid-cols-1 gap-3 rounded-lg bg-slate-50 p-3 text-sm dark:bg-muted/40 sm:grid-cols-3">
                        <div>
                            <dt className="text-xs text-muted-foreground">Total pago</dt>
                            <dd className="font-semibold">{amounts.totalCents === null && totalHint ? totalHint : format(amounts.totalCents)}</dd>
                        </div>
                        <div>
                            <dt className="text-xs text-muted-foreground">Outras pessoas</dt>
                            <dd className="font-semibold text-amber-600 dark:text-amber-400">{format(amounts.sharesCents)}</dd>
                        </div>
                        <div>
                            <dt className="text-xs text-muted-foreground">Sua parte</dt>
                            <dd className={cn("font-semibold", ownNegative ? "text-red-600 dark:text-red-400" : "text-blue-600 dark:text-blue-400")}>
                                {format(amounts.ownCents)}
                            </dd>
                        </div>
                    </dl>

                    {validation.incomplete && (
                        <p className="text-xs text-muted-foreground">Preencha a pessoa e o valor em todas as linhas.</p>
                    )}
                    <FieldError message={validation.total} />
                    <FieldError message={apiError} />
                </div>
            )}

            {!open && (!validation.valid || apiError) && (
                <div className="border-t px-4 py-2">
                    <FieldError message={validation.total ?? apiError ?? (Object.keys(validation.rows).length > 0
                        ? "Há erros na divisão. Abra a seção para corrigir."
                        : "Preencha a pessoa e o valor em todas as linhas.")} />
                </div>
            )}
        </div>
    );
}
