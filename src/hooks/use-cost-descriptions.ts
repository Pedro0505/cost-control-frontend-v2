"use client";

import { createCatalog } from "@/lib/catalog-query";
import { queryKeys } from "@/lib/query-keys";
import { costDescriptionService } from "@/services/cost-description";
import { CostDescription } from "@/types/cost-description";
import { cleanCostDescriptionName, sortCostDescriptions } from "@/utils/cost-description-utils";

const catalog = createCatalog<CostDescription>({
    queryKey: queryKeys.costDescriptions,
    list: () => costDescriptionService.list(),
    sort: sortCostDescriptions
});

export const refreshCostDescriptions = catalog.refresh;

export async function createCostDescription(name: string): Promise<CostDescription> {
    const created = await costDescriptionService.create({ name: cleanCostDescriptionName(name) });
    catalog.upsert(created);
    return created;
}

export async function renameCostDescription(id: number, name: string): Promise<CostDescription> {
    const updated = await costDescriptionService.rename(id, { name: cleanCostDescriptionName(name) });
    catalog.upsert(updated);
    return updated;
}

export async function removeCostDescription(id: number): Promise<void> {
    await costDescriptionService.remove(id);
    catalog.removeItem(id);
}

export function useCostDescriptions() {
    return {
        ...catalog.useCatalog(),
        refresh: refreshCostDescriptions,
        create: createCostDescription,
        rename: renameCostDescription,
        remove: removeCostDescription
    };
}
