import { describe, expect, it } from "vitest";
import { Cost } from "@/types/cost";
import { sortCosts } from "@/utils/cost-sort";

const cost = (id: number, overrides: Partial<Cost> = {}): Cost => ({
    id,
    calculationType: "FIXED",
    amount: 0,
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
    ownAmount: 0,
    pendingReimbursement: 0,
    shares: [],
    ...overrides
});

const ids = (costs: Cost[]) => costs.map(c => c.id);

describe("sortCosts", () => {
    it("mantém a ordem original e joga os pagos para o fim quando não há ordenação", () => {
        const costs = [cost(1, { paid: true }), cost(2), cost(3)];
        expect(ids(sortCosts(costs, null))).toEqual([2, 3, 1]);
    });

    it("ordena por valor dentro de cada grupo", () => {
        const costs = [cost(1, { amount: 10 }), cost(2, { amount: 30, paid: true }), cost(3, { amount: 20 }), cost(4, { amount: 5, paid: true })];
        expect(ids(sortCosts(costs, { key: "amount", direction: "desc" }))).toEqual([3, 1, 2, 4]);
        expect(ids(sortCosts(costs, { key: "amount", direction: "asc" }))).toEqual([1, 3, 4, 2]);
    });

    it("ordena descrição sem diferenciar acentos e maiúsculas", () => {
        const costs = [cost(1, { description: "Água" }), cost(2, { description: "aluguel" }), cost(3, { description: "Bolsa" })];
        expect(ids(sortCosts(costs, { key: "description", direction: "asc" }))).toEqual([1, 2, 3]);
    });

    it("deixa gastos sem categoria por último na ordem crescente", () => {
        const costs = [cost(1), cost(2, { costCategoryName: "Saúde" }), cost(3, { costCategoryName: "Casa" })];
        expect(ids(sortCosts(costs, { key: "category", direction: "asc" }))).toEqual([3, 2, 1]);
    });
});
