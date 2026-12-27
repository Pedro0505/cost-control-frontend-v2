import { Search, X } from "lucide-react";
import { Button } from "@/shadcn/ui/button";
import { Input } from "@/shadcn/ui/input";
import { CostCategory } from "@/types/cost-category";
import { CostFilters, DueFilter, EMPTY_COST_FILTERS, hasActiveFilters, PaidFilter, RecurrentFilter } from "@/utils/cost-filter";
import { formatBRL } from "@/utils/currency-utils";
import { cn } from "@/lib/utils";

type Props = {
    filters: CostFilters;
    onChange: (filters: CostFilters) => void;
    categories: CostCategory[];
    shown: number;
    total: number;
    shownAmount: number;
};

const PAID_LABELS: Record<PaidFilter, string> = { all: "Pagos e não pagos", unpaid: "Não pagos", paid: "Pagos" };
const KIND_LABELS: Record<RecurrentFilter, string> = {
    all: "Todos os tipos",
    recurrent: "Recorrentes",
    installment: "Parcelados",
    single: "Avulsos"
};
const DUE_LABELS: Record<DueFilter, string> = { all: "Qualquer vencimento", week: "Vence em 7 dias", overdue: "Vencidos" };

function FilterSelect({ label, value, active, onChange, options }: {
    label: string;
    value: string;
    active: boolean;
    onChange: (value: string) => void;
    options: [string, string][];
}) {
    return (
        <select
            aria-label={label}
            value={value}
            onChange={event => onChange(event.target.value)}
            className={cn(
                "h-9 max-w-[200px] rounded-md border border-input bg-card px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                active && "border-primary/60 font-medium"
            )}
        >
            {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>
    );
}

export function CostFiltersBar({ filters, onChange, categories, shown, total, shownAmount }: Props) {
    const active = hasActiveFilters(filters);
    const categoryOptions: [string, string][] = [
        ["all", "Todas as categorias"],
        ...categories.map((category): [string, string] => [String(category.id), category.name]),
        ["none", "Sem categoria"]
    ];

    return (
        <div className="mb-4 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                    <Input
                        type="search"
                        aria-label="Buscar gastos"
                        placeholder="Buscar gasto, categoria ou pessoa"
                        value={filters.text}
                        onChange={event => onChange({ ...filters, text: event.target.value })}
                        className="bg-card pl-8"
                    />
                </div>
                <FilterSelect
                    label="Filtrar por categoria"
                    value={String(filters.category)}
                    active={filters.category !== "all"}
                    options={categoryOptions}
                    onChange={value => onChange({ ...filters, category: value === "all" || value === "none" ? value : Number(value) })}
                />
                <FilterSelect
                    label="Filtrar por situação"
                    value={filters.paid}
                    active={filters.paid !== "all"}
                    options={Object.entries(PAID_LABELS)}
                    onChange={value => onChange({ ...filters, paid: value as PaidFilter })}
                />
                <FilterSelect
                    label="Filtrar por tipo"
                    value={filters.kind}
                    active={filters.kind !== "all"}
                    options={Object.entries(KIND_LABELS)}
                    onChange={value => onChange({ ...filters, kind: value as RecurrentFilter })}
                />
                <FilterSelect
                    label="Filtrar por vencimento"
                    value={filters.due}
                    active={filters.due !== "all"}
                    options={Object.entries(DUE_LABELS)}
                    onChange={value => onChange({ ...filters, due: value as DueFilter })}
                />
                {active && (
                    <Button variant="ghost" size="sm" className="gap-1" onClick={() => onChange(EMPTY_COST_FILTERS)}>
                        <X className="h-4 w-4" /> Limpar
                    </Button>
                )}
            </div>
            {active && (
                <p className="text-sm text-muted-foreground" aria-live="polite">
                    {shown} de {total} {total === 1 ? "gasto" : "gastos"} · {formatBRL(shownAmount)}
                </p>
            )}
        </div>
    );
}
