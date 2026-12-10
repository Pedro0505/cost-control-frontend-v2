import { CostDescription, CostDescriptionSelection } from "@/types/cost-description";

export const cleanCostDescriptionName = (name: string): string => name.trim().replace(/\s+/g, " ");

export const normalizeCostDescriptionName = (name: string): string =>
    cleanCostDescriptionName(name).toLocaleLowerCase("pt-BR");

const foldForSearch = (value: string): string =>
    normalizeCostDescriptionName(value).normalize("NFD").replace(/[̀-ͯ]/g, "");

export const filterCostDescriptions = (items: CostDescription[], query: string): CostDescription[] => {
    const folded = foldForSearch(query);
    if (!folded) return items;
    return items.filter(item => foldForSearch(item.name).includes(folded));
};

export const findEquivalentCostDescription = (
    items: CostDescription[],
    name: string
): CostDescription | undefined => {
    const normalized = normalizeCostDescriptionName(name);
    if (!normalized) return undefined;
    return items.find(item => normalizeCostDescriptionName(item.name) === normalized);
};

export const sortCostDescriptions = (items: CostDescription[]): CostDescription[] =>
    [...items].sort((a, b) => b.usageCount - a.usageCount || a.name.localeCompare(b.name, "pt-BR"));

export const upsertCostDescription = (items: CostDescription[], item: CostDescription): CostDescription[] =>
    sortCostDescriptions([...items.filter(existing => existing.id !== item.id), item]);

export const toCostDescriptionPayload = (
    selection: CostDescriptionSelection
): { costDescriptionId: number } | { description: string } =>
    selection.id !== null
        ? { costDescriptionId: selection.id }
        : { description: cleanCostDescriptionName(selection.name) };

export const EMPTY_COST_DESCRIPTION: CostDescriptionSelection = { id: null, name: "" };
