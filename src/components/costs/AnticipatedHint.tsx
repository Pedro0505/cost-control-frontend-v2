import { Cost } from "@/types/cost";
import { anticipatedOf, unpaidOf } from "@/utils/cost-share-utils";
import { formatBRL } from "@/utils/currency-utils";

export function AnticipatedHint({ cost }: { cost: Cost }) {
    const anticipated = anticipatedOf(cost.shares);
    if (cost.paid || anticipated <= 0) return null;

    return (
        <span className="text-xs text-muted-foreground">
            {formatBRL(anticipated)} já antecipado · <span className="font-medium text-orange-600 dark:text-orange-400">falta pagar {formatBRL(unpaidOf(cost))}</span>
        </span>
    );
}
