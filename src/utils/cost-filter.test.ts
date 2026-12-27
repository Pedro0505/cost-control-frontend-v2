import { describe, expect, it } from "vitest";
import { Cost } from "@/types/cost";
import { CostFilters, EMPTY_COST_FILTERS, filterCosts, hasActiveFilters } from "@/utils/cost-filter";

const TODAY = "2026-12-28";

const cost = (id: number, overrides: Partial<Cost> = {}): Cost => ({
    id,
    calculationType: "FIXED",
    amount: 10,
    percentage: 0,
    description: `Gasto ${id}`,
    costDescriptionId: id,
    costCategoryId: null,
    costCategoryName: null,
    recurrent: false,
    paid: false,
    paymentDate: null,
    referenceYear: 2026,
    referenceMonth: 12,
    sharedAmount: 0,
    ownAmount: 10,
    pendingReimbursement: 0,
    shares: [],
    ...overrides
});

const ids = (costs: Cost[], filters: Partial<CostFilters>) =>
    filterCosts(costs, { ...EMPTY_COST_FILTERS, ...filters }, TODAY).map(c => c.id);

describe("filterCosts", () => {
    it("não esconde nada sem filtros", () => {
        expect(ids([cost(1), cost(2)], {})).toEqual([1, 2]);
        expect(hasActiveFilters(EMPTY_COST_FILTERS)).toBe(false);
        expect(hasActiveFilters({ ...EMPTY_COST_FILTERS, text: "  " })).toBe(false);
    });

    it("busca por descrição ou categoria sem diferenciar acentos", () => {
        const costs = [cost(1, { description: "Água" }), cost(2, { costCategoryName: "Saúde" }), cost(3)];
        expect(ids(costs, { text: "agua" })).toEqual([1]);
        expect(ids(costs, { text: "SAUDE" })).toEqual([2]);
    });

    it("filtra por categoria e por gastos sem categoria", () => {
        const costs = [cost(1, { costCategoryId: 7 }), cost(2)];
        expect(ids(costs, { category: 7 })).toEqual([1]);
        expect(ids(costs, { category: "none" })).toEqual([2]);
    });

    it("filtra por situação e tipo", () => {
        const costs = [cost(1, { paid: true }), cost(2, { recurrent: true }), cost(3, { installmentNumber: 2, installmentCount: 10 })];
        expect(ids(costs, { paid: "paid" })).toEqual([1]);
        expect(ids(costs, { paid: "unpaid" })).toEqual([2, 3]);
        expect(ids(costs, { kind: "recurrent" })).toEqual([2]);
        expect(ids(costs, { kind: "installment" })).toEqual([3]);
        expect(ids(costs, { kind: "single" })).toEqual([1]);
    });

    it("mostra o que vence de hoje até o sétimo dia, mesmo virando o ano", () => {
        const costs = [
            cost(1, { paymentDate: "2026-12-27" }),
            cost(2, { paymentDate: "2026-12-28" }),
            cost(3, { paymentDate: "2027-01-03" }),
            cost(4, { paymentDate: "2027-01-04" }),
            cost(5, { paymentDate: "2026-12-29", paid: true }),
            cost(6)
        ];
        expect(ids(costs, { due: "week" })).toEqual([2, 3]);
        expect(ids(costs, { due: "overdue" })).toEqual([1]);
    });

    it("combina os filtros", () => {
        const costs = [cost(1, { description: "Luz", paid: true }), cost(2, { description: "Luz" }), cost(3)];
        expect(ids(costs, { text: "luz", paid: "unpaid" })).toEqual([2]);
    });
});
