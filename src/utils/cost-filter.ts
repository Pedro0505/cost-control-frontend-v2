import { Cost } from "@/types/cost";

export type PaidFilter = "all" | "paid" | "unpaid";
export type RecurrentFilter = "all" | "recurrent" | "single" | "installment";
export type DueFilter = "all" | "week" | "overdue";
export type CategoryFilter = "all" | "none" | number;

export interface CostFilters {
    text: string;
    category: CategoryFilter;
    paid: PaidFilter;
    kind: RecurrentFilter;
    due: DueFilter;
}

export const EMPTY_COST_FILTERS: CostFilters = { text: "", category: "all", paid: "all", kind: "all", due: "all" };

export const DUE_SOON_DAYS = 7;

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

const addDays = (isoDate: string, days: number) => {
    const date = new Date(`${isoDate}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
};

export const isInstallment = (cost: Cost) => !!cost.installmentCount && !!cost.installmentNumber;

export const hasActiveFilters = (filters: CostFilters) =>
    filters.text.trim() !== "" || filters.category !== "all" || filters.paid !== "all" || filters.kind !== "all" || filters.due !== "all";

const matchesText = (cost: Cost, text: string) => {
    const term = normalize(text);
    if (!term) return true;
    return [cost.description, cost.costCategoryName ?? "", ...cost.shares.map(share => share.personName)]
        .some(value => normalize(value).includes(term));
};

const matchesKind = (cost: Cost, kind: RecurrentFilter) => {
    switch (kind) {
        case "all": return true;
        case "recurrent": return cost.recurrent;
        case "installment": return isInstallment(cost);
        case "single": return !cost.recurrent && !isInstallment(cost);
    }
};

const matchesDue = (cost: Cost, due: DueFilter, today: string) => {
    if (due === "all") return true;
    if (cost.paid || !cost.paymentDate) return false;
    if (due === "overdue") return cost.paymentDate < today;
    return cost.paymentDate >= today && cost.paymentDate <= addDays(today, DUE_SOON_DAYS - 1);
};

export const filterCosts = (costs: Cost[], filters: CostFilters, today: string): Cost[] =>
    costs.filter(cost =>
        matchesText(cost, filters.text)
        && (filters.category === "all" || (filters.category === "none" ? cost.costCategoryId === null : cost.costCategoryId === filters.category))
        && (filters.paid === "all" || cost.paid === (filters.paid === "paid"))
        && matchesKind(cost, filters.kind)
        && matchesDue(cost, filters.due, today)
    );
