"use client";

import { createCatalog } from "@/lib/catalog-query";
import { queryKeys } from "@/lib/query-keys";
import { costCategoryService } from "@/services/cost-category";
import { CostCategory } from "@/types/cost-category";
import { cleanCostDescriptionName } from "@/utils/cost-description-utils";
import { sortCostCategories } from "@/utils/cost-category-utils";

const catalog = createCatalog<CostCategory>({
    queryKey: queryKeys.costCategories,
    list: () => costCategoryService.list(),
    sort: sortCostCategories
});

export const refreshCostCategories = catalog.refresh;

export async function createCostCategory(name: string): Promise<CostCategory> {
    const created = await costCategoryService.create({ name: cleanCostDescriptionName(name) });
    catalog.upsert(created);
    return created;
}

export async function renameCostCategory(id: number, name: string): Promise<CostCategory> {
    const updated = await costCategoryService.rename(id, { name: cleanCostDescriptionName(name) });
    catalog.upsert(updated);
    return updated;
}

export async function removeCostCategory(id: number): Promise<void> {
    await costCategoryService.remove(id);
    catalog.removeItem(id);
}

export function useCostCategories() {
    return {
        ...catalog.useCatalog(),
        refresh: refreshCostCategories,
        create: createCostCategory,
        rename: renameCostCategory,
        remove: removeCostCategory
    };
}
