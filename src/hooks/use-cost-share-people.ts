"use client";

import { createCatalog } from "@/lib/catalog-query";
import { queryKeys } from "@/lib/query-keys";
import { costSharePersonService } from "@/services/cost-share-person";
import { CostSharePerson } from "@/types/cost-share";
import { cleanCostDescriptionName, sortCostDescriptions } from "@/utils/cost-description-utils";

const catalog = createCatalog<CostSharePerson>({
    queryKey: queryKeys.costSharePeople,
    list: () => costSharePersonService.list(),
    sort: sortCostDescriptions
});

export const refreshCostSharePeople = catalog.refresh;

export async function renameCostSharePerson(id: number, name: string): Promise<CostSharePerson> {
    const updated = await costSharePersonService.rename(id, { name: cleanCostDescriptionName(name) });
    catalog.upsert(updated);
    return updated;
}

export async function removeCostSharePerson(id: number): Promise<void> {
    await costSharePersonService.remove(id);
    catalog.removeItem(id);
}

export function useCostSharePeople() {
    return {
        ...catalog.useCatalog(),
        refresh: refreshCostSharePeople,
        rename: renameCostSharePerson,
        remove: removeCostSharePerson
    };
}
