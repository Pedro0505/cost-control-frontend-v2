import { Cost } from "@/types/cost";

export type SortKey = "description" | "category" | "amount" | "paymentDate" | "recurrent";
export type SortState = { key: SortKey; direction: "asc" | "desc" } | null;

export const sortValue = (cost: Cost, key: SortKey): string | number => {
    switch (key) {
        case "description": return cost.description;
        case "category": return cost.costCategoryName ?? "\uffff";
        case "amount": return cost.amount ?? 0;
        case "paymentDate": return cost.paymentDate ?? "";
        case "recurrent": return cost.recurrent ? "Sim" : "Não";
    }
};

export const compareCosts = (a: Cost, b: Cost, sort: NonNullable<SortState>) => {
    const left = sortValue(a, sort.key);
    const right = sortValue(b, sort.key);
    const result = typeof left === "number" && typeof right === "number"
        ? left - right
        : String(left).localeCompare(String(right), "pt-BR", { sensitivity: "base" });
    return sort.direction === "asc" ? result : -result;
};

export const sortCosts = (costs: Cost[], sort: SortState): Cost[] => {
    const sortGroup = (group: Cost[]) => (sort ? [...group].sort((a, b) => compareCosts(a, b, sort)) : group);
    return [...sortGroup(costs.filter(cost => !cost.paid)), ...sortGroup(costs.filter(cost => cost.paid))];
};
