import { CostDescriptionSelection } from "@/types/cost-description";

export interface CatalogEntry {
    id: number;
    name: string;
    usageCount: number;
}

export const cleanCostDescriptionName = (name: string): string => name.trim().replace(/\s+/g, " ");

export const normalizeCostDescriptionName = (name: string): string =>
    cleanCostDescriptionName(name).toLocaleLowerCase("pt-BR");

const foldForSearch = (value: string): string =>
    normalizeCostDescriptionName(value).normalize("NFD").replace(/[̀-ͯ]/g, "");

export const filterCostDescriptions = <T extends CatalogEntry>(items: T[], query: string): T[] => {
    const folded = foldForSearch(query);
    if (!folded) return items;
    return items.filter(item => foldForSearch(item.name).includes(folded));
};

export const findEquivalentCostDescription = <T extends CatalogEntry>(
    items: T[],
    name: string
): T | undefined => {
    const normalized = normalizeCostDescriptionName(name);
    if (!normalized) return undefined;
    return items.find(item => normalizeCostDescriptionName(item.name) === normalized);
};

export const sortCostDescriptions = <T extends CatalogEntry>(items: T[]): T[] =>
    [...items].sort((a, b) => b.usageCount - a.usageCount || a.name.localeCompare(b.name, "pt-BR"));

export const upsertCostDescription = <T extends CatalogEntry>(items: T[], item: T): T[] =>
    sortCostDescriptions([...items.filter(existing => existing.id !== item.id), item]);

export const toCostDescriptionPayload = (
    selection: CostDescriptionSelection
): { costDescriptionId: number } | { description: string } =>
    selection.id !== null
        ? { costDescriptionId: selection.id }
        : { description: cleanCostDescriptionName(selection.name) };

export const EMPTY_COST_DESCRIPTION: CostDescriptionSelection = { id: null, name: "" };
