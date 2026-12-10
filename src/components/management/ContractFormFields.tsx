import { Input } from "@/shadcn/ui/input";
import { Label } from "@/shadcn/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shadcn/ui/select";
import { FieldError } from "@/components/forms/FieldError";
import { ContractKind } from "@/types/contract";
import { ContractFormErrors, ContractFormValues } from "@/utils/contract-form";
import { sanitizeDecimalInput } from "@/utils/form-utils";

interface Props {
    idPrefix: string;
    kind: ContractKind;
    onKindChange?: (kind: ContractKind) => void;
    kindLocked?: boolean;
    values: ContractFormValues;
    errors: ContractFormErrors;
    onChange: (patch: Partial<ContractFormValues>) => void;
}

export function ContractFormFields({ idPrefix, kind, onKindChange, kindLocked, values, errors, onChange }: Props) {
    const moneyInput = (field: "hourlyRate" | "netSalary" | "grossSalary", label: string) => (
        <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-${field}`}>{label}</Label>
            <Input
                id={`${idPrefix}-${field}`}
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={values[field]}
                aria-invalid={!!errors[field]}
                onChange={e => onChange({ [field]: sanitizeDecimalInput(e.target.value) })}
            />
            <FieldError message={errors[field]} />
        </div>
    );

    return (
        <div className="space-y-4">
            <div className="space-y-2">
                <Label>Tipo de Contrato</Label>
                <Select value={kind} onValueChange={(v: ContractKind) => onKindChange?.(v)} disabled={kindLocked}>
                    <SelectTrigger aria-label="Tipo de Contrato"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="PJ">PJ</SelectItem>
                        <SelectItem value="CLT">CLT</SelectItem>
                    </SelectContent>
                </Select>
                {kindLocked && <p className="text-xs text-muted-foreground">O tipo do contrato não pode ser alterado.</p>}
            </div>

            {kind === "PJ" ? (
                moneyInput("hourlyRate", "Valor da Hora (R$)")
            ) : (
                <div className="grid grid-cols-2 gap-4">
                    {moneyInput("grossSalary", "Salário Bruto (R$)")}
                    {moneyInput("netSalary", "Salário Líquido (R$)")}
                </div>
            )}

            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor={`${idPrefix}-init`}>Data Início</Label>
                    <Input
                        id={`${idPrefix}-init`}
                        type="date"
                        value={values.contractInitDate}
                        aria-invalid={!!errors.contractInitDate}
                        onChange={e => onChange({ contractInitDate: e.target.value })}
                    />
                    <FieldError message={errors.contractInitDate} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor={`${idPrefix}-end`}>Data Fim (Opcional)</Label>
                    <Input
                        id={`${idPrefix}-end`}
                        type="date"
                        min={values.contractInitDate || undefined}
                        value={values.contractEndDate}
                        aria-invalid={!!errors.contractEndDate}
                        onChange={e => onChange({ contractEndDate: e.target.value })}
                    />
                    <FieldError message={errors.contractEndDate} />
                </div>
            </div>
        </div>
    );
}
