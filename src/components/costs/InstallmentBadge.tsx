import { Cost } from "@/types/cost";
import { isInstallment } from "@/utils/cost-filter";

export function InstallmentBadge({ cost }: { cost: Cost }) {
    if (!isInstallment(cost)) return null;
    return (
        <span
            title={`Parcela ${cost.installmentNumber} de ${cost.installmentCount}`}
            className="inline-block whitespace-nowrap rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium tabular-nums text-violet-700 no-underline dark:bg-violet-500/15 dark:text-violet-300"
        >
            {cost.installmentNumber}/{cost.installmentCount}
        </span>
    );
}
