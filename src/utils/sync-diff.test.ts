import { describe, expect, it } from "vitest";
import { SyncCost, SyncPackage } from "@/types/sync";
import { buildSyncDiff, parseSyncPackage } from "@/utils/sync-diff";

const cost = (paymentDate: string | null): SyncCost =>
    ({ description: "Aluguel", category: null, amount: "1000.00", percentage: "0.00", calculationType: "FIXED", paid: false, recurrent: true, shares: [], paymentDate });

const pkg = (costs: SyncCost[]): SyncPackage => ({
    format: "cost-control-sync",
    version: 2,
    source: "web",
    exportedAt: "",
    contracts: [],
    people: [],
    categories: [],
    deletedContracts: [],
    months: [{ year: 2026, month: 1, incomes: [], costs, pjWorks: [] }]
});

describe("payment date in sync", () => {
    it("keeps the payment date when parsing a package", () => {
        const parsed = parseSyncPackage(JSON.stringify(pkg([cost("2026-02-10")])));
        expect(parsed.months[0].costs[0].paymentDate).toBe("2026-02-10");
    });

    it("reads a missing payment date as none", () => {
        const withoutDate: Partial<SyncCost> = cost(null);
        delete withoutDate.paymentDate;
        const parsed = parseSyncPackage(JSON.stringify(pkg([withoutDate as SyncCost])));
        expect(parsed.months[0].costs[0].paymentDate).toBeNull();
    });

    it("reports a payment date change", () => {
        const diff = buildSyncDiff(pkg([cost(null)]), pkg([cost("2026-02-10")]));
        const change = diff.months[0].costs[0];
        expect(change.kind).toBe("changed");
        expect(change.changes).toEqual([{ label: "Data de pagamento", from: "no mês do gasto", to: "10/02/2026" }]);
    });
});
