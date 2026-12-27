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

describe("devoluções na sincronização", () => {
    const shared = (share: object): SyncCost => ({ ...cost(null), shares: [{ person: "João", amount: "200.00", reimbursed: false, ...share }] });
    const kindOf = (a: SyncCost, b: SyncCost) => buildSyncDiff(pkg([a]), pkg([b])).months[0].costs[0];

    it("lê o formato antigo como devolução total", () => {
        const parsed = parseSyncPackage(JSON.stringify(pkg([shared({ reimbursed: true })])));
        expect(parsed.months[0].costs[0].shares[0].refunds).toEqual([{ amount: "200.00", date: null, anticipated: false }]);
        expect(kindOf(shared({ reimbursed: true }), parsed.months[0].costs[0]).kind).toBe("same");
    });

    it("mostra a devolução parcial que mudou", () => {
        const refunds = [{ amount: "50.00", date: "2026-12-23", anticipated: true }];
        const diff = kindOf(shared({}), shared({ refunds }));
        expect(diff.kind).toBe("changed");
        expect(diff.changes[0].to.replace(/\u00a0/g, " ")).toBe("R$ 200,00, devolveu R$ 50,00 em 23/12/2026 (antecipado na fatura)");
        expect(kindOf(shared({ refunds }), shared({ refunds: [{ ...refunds[0], anticipated: false }] })).kind).toBe("changed");
    });
});
