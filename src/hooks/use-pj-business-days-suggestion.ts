import { useEffect, useState } from "react";
import { BusinessDaysResponse } from "@/types/business-days";
import { getPjIncomeBusinessDaysSuggestion } from "@/services/business-days";
import { isIsoDate } from "@/utils/form-utils";

export function usePjBusinessDaysSuggestion(referenceDate: string, enabled: boolean) {
    const [data, setData] = useState<BusinessDaysResponse | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!enabled || !isIsoDate(referenceDate)) {
            setData(null);
            setLoading(false);
            return;
        }

        let ignore = false;
        setLoading(true);

        getPjIncomeBusinessDaysSuggestion(referenceDate)
            .then((response) => {
                if (!ignore) setData(response);
            })
            .catch(() => {
                if (!ignore) setData(null);
            })
            .finally(() => {
                if (!ignore) setLoading(false);
            });

        return () => {
            ignore = true;
        };
    }, [referenceDate, enabled]);

    return { data, loading };
}
