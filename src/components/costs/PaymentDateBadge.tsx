import { Cost } from "@/types/cost";
import { formatDateString, shortMonthYearLabel } from "@/utils/date-utils";

export function PaymentDateBadge({ cost }: { cost: Cost }) {
    if (!cost.paymentDate) return <span className="text-xs text-muted-foreground">No mês</span>;
    const paymentYear = Number(cost.paymentDate.slice(0, 4));
    const paymentMonth = Number(cost.paymentDate.slice(5, 7));
    const otherMonth = paymentYear !== cost.referenceYear || paymentMonth !== cost.referenceMonth;
    return (
        <span className="inline-flex flex-col items-start gap-1 whitespace-nowrap">
            <span className="tabular-nums">{formatDateString(cost.paymentDate)}</span>
            {otherMonth && (
                <span
                    title={`Pago em ${shortMonthYearLabel(paymentYear, paymentMonth)}`}
                    className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                >
                    em {shortMonthYearLabel(paymentYear, paymentMonth)}
                </span>
            )}
        </span>
    );
}
