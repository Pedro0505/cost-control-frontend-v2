import { Line, LineGroup } from "@/utils/clt-pj-comparison";
import { formatBRL } from "@/utils/currency-utils";
import { cn } from "@/lib/utils";

const groupLines = (lines: Line[]) => {
    const groups = new Map<LineGroup, Line[]>();
    lines.forEach(line => groups.set(line.group, [...(groups.get(line.group) ?? []), line]));
    return [...groups.entries()];
};

const total = (lines: Line[]) => lines.reduce((sum, line) => sum + line.amount, 0);

export function ResultCard({ title, annual, monthly, lines, highlight }: {
    title: string;
    annual: number;
    monthly: number;
    lines: Line[];
    highlight: boolean;
}) {
    const deductions = -total(lines.filter(line => line.deduction && line.group !== "Custos"));

    return (
        <div className={cn("rounded-xl border bg-card p-5 shadow-sm", highlight && "ring-2 ring-emerald-500/40")}>
            <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-semibold">{title}</h3>
                <span className="text-xs text-muted-foreground">{formatBRL(monthly)}/mês em média</span>
            </div>
            <p className="mt-1 text-xl font-bold tabular-nums">
                {formatBRL(annual)} <span className="text-sm font-normal text-muted-foreground">no ano</span>
            </p>
            {deductions > 0 && (
                <p className="text-xs text-muted-foreground">
                    {formatBRL(deductions)} em impostos e contribuições no ano
                </p>
            )}

            <div className="mt-4 space-y-3 text-sm">
                {groupLines(lines).map(([group, items]) => {
                    const subtotal = total(items);
                    return (
                        <section key={group} aria-label={group}>
                            <div className="flex justify-between gap-3 border-b pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                <span>{group}</span>
                                {items.length > 1 && (
                                    <span className={cn("tabular-nums", subtotal < 0 && "text-red-600 dark:text-red-400")}>{formatBRL(subtotal)}</span>
                                )}
                            </div>
                            <dl className="mt-1.5 space-y-1">
                                {items.map((line, index) => (
                                    <div key={`${line.label}-${index}`} className={cn("flex justify-between gap-3", line.deduction && "pl-3")}>
                                        <dt className="min-w-0 truncate text-muted-foreground" title={line.label}>
                                            {line.deduction && <span aria-hidden="true">− </span>}{line.label}
                                        </dt>
                                        <dd className={cn("shrink-0 tabular-nums", line.amount < 0 && "text-red-600 dark:text-red-400")}>
                                            {formatBRL(line.amount)}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    );
                })}
            </div>
        </div>
    );
}
