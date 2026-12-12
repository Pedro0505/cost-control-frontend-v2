import { CATEGORY_PALETTE, UNCATEGORIZED_COLOR } from "@/utils/cost-analytics-utils";
import { PeriodCategory } from "@/types/cost-category";

export type PeriodCategoryColor = (category: Pick<PeriodCategory, "id">) => string;

export const createPeriodCategoryColors = (categoryIds: (number | null)[]): PeriodCategoryColor => {
    const sorted = Array.from(new Set(categoryIds.filter((id): id is number => id !== null))).sort((a, b) => a - b);
    const colors = new Map(sorted.map((id, index) => [id, CATEGORY_PALETTE[index % CATEGORY_PALETTE.length]]));
    return ({ id }) => (id === null ? UNCATEGORIZED_COLOR : colors.get(id) ?? CATEGORY_PALETTE[Math.abs(id) % CATEGORY_PALETTE.length]);
};

export const categoryKey = (category: Pick<PeriodCategory, "id">) => (category.id === null ? "uncategorized" : `c${category.id}`);
