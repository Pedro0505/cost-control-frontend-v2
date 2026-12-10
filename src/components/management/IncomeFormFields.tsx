"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { Input } from "@/shadcn/ui/input";
import { Label } from "@/shadcn/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shadcn/ui/select";
import { FieldError } from "@/components/forms/FieldError";
import { usePjBusinessDaysSuggestion } from "@/hooks/use-pj-business-days-suggestion";
import { ContractType } from "@/types/income";
import { buildIncomeDescription, IncomeFormErrors, IncomeFormValues } from "@/utils/income-form";
import { allMonths, formatDateString } from "@/utils/date-utils";
import { sanitizeDecimalInput, sanitizeIntegerInput } from "@/utils/form-utils";

interface Props {
    idPrefix: string;
    values: IncomeFormValues;
    errors: IncomeFormErrors;
    onChange: (patch: Partial<IncomeFormValues>) => void;
    typeLocked?: boolean;
    dateBounds?: { min: string; max: string };
    initialBusinessDaysEdited?: boolean;
    autoDescription?: boolean;
}

export function IncomeFormFields({
    idPrefix,
    values,
    errors,
    onChange,
    typeLocked,
    dateBounds,
    initialBusinessDaysEdited = false,
    autoDescription = false
}: Props) {
    const isPj = values.contractType === "PJ";
    const [businessDaysEdited, setBusinessDaysEdited] = useState(initialBusinessDaysEdited);
    const { data: suggestion, loading: suggestionLoading } = usePjBusinessDaysSuggestion(values.referenceDate, isPj);

    useEffect(() => {
        if (businessDaysEdited) return;
        onChange({ businessDays: suggestion ? String(suggestion.businessDays) : "" });
    }, [suggestion, businessDaysEdited, onChange]);

    const [descriptionEdited, setDescriptionEdited] = useState(!autoDescription);

    useEffect(() => {
        if (descriptionEdited) return;
        onChange({ description: buildIncomeDescription(values.contractType, values.referenceDate) });
    }, [values.contractType, values.referenceDate, descriptionEdited, onChange]);

    const suggestionMonthLabel = suggestion
        ? `${allMonths[suggestion.month - 1].month_name.toLowerCase()}/${suggestion.year}`
        : null;

    const suggestionHolidays = suggestion?.holidays
        .filter(holiday => holiday.onBusinessDay)
        .map(holiday => `${formatDateString(holiday.date).slice(0, 5)} ${holiday.name}`)
        .join(", ");

    const applySuggestion = () => {
        if (!suggestion) return;
        setBusinessDaysEdited(false);
        onChange({ businessDays: String(suggestion.businessDays) });
    };

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label>Tipo de Contrato</Label>
                    <Select
                        value={values.contractType}
                        onValueChange={(v: ContractType) => onChange({ contractType: v })}
                        disabled={typeLocked}
                    >
                        <SelectTrigger aria-label="Tipo de Contrato"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="PJ">PJ</SelectItem>
                            <SelectItem value="CLT">CLT</SelectItem>
                        </SelectContent>
                    </Select>
                    <FieldError message={errors.contractType} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor={`${idPrefix}-description`}>Descrição</Label>
                    <Input
                        id={`${idPrefix}-description`}
                        placeholder="Ex: Salário"
                        value={values.description}
                        aria-invalid={!!errors.description}
                        onChange={e => {
                            setDescriptionEdited(autoDescription ? e.target.value.trim() !== "" : true);
                            onChange({ description: e.target.value });
                        }}
                    />
                    <FieldError message={errors.description} />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor={`${idPrefix}-amount`}>Valor (R$, opcional)</Label>
                    <Input
                        id={`${idPrefix}-amount`}
                        type="text"
                        inputMode="decimal"
                        placeholder="Automático"
                        value={values.amount}
                        aria-invalid={!!errors.amount}
                        onChange={e => onChange({ amount: sanitizeDecimalInput(e.target.value) })}
                    />
                    {errors.amount ? (
                        <FieldError message={errors.amount} />
                    ) : (
                        <p className="text-[11px] leading-snug text-muted-foreground">
                            Vazio ou 0 usa o valor automático
                            {isPj ? " (8h × dias úteis × valor/hora)." : " (salário líquido)."}
                        </p>
                    )}
                </div>
                <div className="space-y-2">
                    <Label htmlFor={`${idPrefix}-date`}>Data</Label>
                    <Input
                        id={`${idPrefix}-date`}
                        type="date"
                        min={dateBounds?.min}
                        max={dateBounds?.max}
                        value={values.referenceDate}
                        aria-invalid={!!errors.referenceDate}
                        onChange={e => onChange({ referenceDate: e.target.value })}
                    />
                    {errors.referenceDate ? (
                        <FieldError message={errors.referenceDate} />
                    ) : dateBounds ? (
                        <p className="text-[11px] leading-snug text-muted-foreground">A data só pode mudar dentro do mesmo mês.</p>
                    ) : null}
                </div>
            </div>

            {isPj && (
                <div className="space-y-2">
                    <Label htmlFor={`${idPrefix}-business-days`}>
                        {suggestion
                            ? `Dias úteis trabalhados em ${suggestionMonthLabel} (sugestão: ${suggestion.businessDays})`
                            : "Dias Úteis Trabalhados (opcional)"}
                    </Label>
                    <div className="flex items-center gap-2">
                        <Input
                            id={`${idPrefix}-business-days`}
                            type="text"
                            inputMode="numeric"
                            placeholder={suggestionLoading ? "Calculando..." : "Calculado automaticamente"}
                            value={values.businessDays}
                            aria-invalid={!!errors.businessDays}
                            onChange={e => {
                                setBusinessDaysEdited(true);
                                onChange({ businessDays: sanitizeIntegerInput(e.target.value) });
                            }}
                        />
                        {suggestion && values.businessDays !== String(suggestion.businessDays) && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9 shrink-0 text-gray-400 dark:text-slate-500 hover:text-primary"
                                title="Usar sugestão"
                                aria-label="Usar sugestão"
                                onClick={applySuggestion}
                            >
                                <RotateCcw className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                    {errors.businessDays ? (
                        <FieldError message={errors.businessDays} />
                    ) : suggestionHolidays ? (
                        <p className="text-xs text-gray-400 dark:text-slate-500">Feriados: {suggestionHolidays}</p>
                    ) : null}
                </div>
            )}
        </div>
    );
}
