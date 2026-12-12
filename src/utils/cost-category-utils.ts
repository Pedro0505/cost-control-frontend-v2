import { CostCategory, CostCategoryPayload, CostCategorySelection } from "@/types/cost-category";
import { CatalogEntry, cleanCostDescriptionName } from "@/utils/cost-description-utils";

export const EMPTY_COST_CATEGORY: CostCategorySelection = { id: null, name: "" };

export const sortCostCategories = (items: CostCategory[]): CostCategory[] =>
    [...items].sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }));

export const toCategoryCatalogEntries = (items: CostCategory[]): CatalogEntry[] =>
    items.map(item => ({ id: item.id, name: item.name, usageCount: item.descriptionCount }));

export const toCostCategoryPayload = (selection: CostCategorySelection): CostCategoryPayload => {
    if (selection.id !== null) return { applyCategory: true, costCategoryId: selection.id };
    const name = cleanCostDescriptionName(selection.name);
    return name ? { applyCategory: true, categoryName: name } : { applyCategory: true };
};

export const categorySelectionOf = (id: number | null | undefined, name: string | null | undefined): CostCategorySelection =>
    id ? { id, name: name ?? "" } : EMPTY_COST_CATEGORY;

export const descriptionCountLabel = (count: number) => `${count} ${count === 1 ? "descrição" : "descrições"}`;

export const costCountLabel = (count: number) => `${count} ${count === 1 ? "custo" : "custos"}`;
