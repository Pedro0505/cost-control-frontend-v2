import { describe, expect, it } from "vitest";
import { SyncContract, SyncDeletedContract, SyncMonth, SyncPackage } from "@/types/sync";
import { reconcileContracts } from "@/utils/sync-contracts";
import { buildSyncDiff } from "@/utils/sync-diff";

const contract = (initDate: string, endDate: string | null = null): SyncContract =>
    ({ key: `PJ:${initDate}`, type: "PJ", initDate, endDate, hourlyRate: "10.00", grossSalary: null, netSalary: null });

const month = (value: number, contractKey: string, description = "Água"): SyncMonth => ({
    year: 2026,
    month: value,
    incomes: [{ description: "Renda", amount: "10.00", referenceDate: `2026-0${value}-05`, contractKey, manualAmount: null }],
    costs: [{ description, amount: "5.00", percentage: "0", calculationType: "FIXED", paid: false, recurrent: false, shares: [] }],
    pjWorks: []
});

const pkg = (contracts: SyncContract[], months: SyncMonth[], deletedContracts: SyncDeletedContract[] = []): SyncPackage =>
    ({ format: "cost-control-sync", version: 2, source: "web", exportedAt: "", contracts, people: [], categories: [], months, deletedContracts });

const defaults = { restoreDeleted: false, applyDeletions: true };
const old = contract("2026-01-01", "2026-02-28");
const current = contract("2026-03-01");
const moved = contract("2026-04-01");

describe("reconcileContracts", () => {
    it("não traz de volta o contrato apagado aqui", () => {
        const local = pkg([current], [month(3, current.key)], [{ key: old.key, replacedBy: null }]);
        const incoming = pkg([old, current], [month(1, old.key), month(3, current.key)]);

        const kept = reconcileContracts(local, incoming, defaults);
        expect(kept.deletedHere).toEqual([old]);
        expect(kept.incoming.months.map(m => m.month)).toEqual([3]);
        expect(reconcileContracts(local, incoming, { ...defaults, restoreDeleted: true }).incoming.months).toHaveLength(2);
    });

    it("apaga o contrato apagado do outro lado e avisa quais meses saem", () => {
        const local = pkg([old, current], [month(1, old.key), month(3, current.key)]);
        const incoming = pkg([current], [month(3, current.key)], [{ key: old.key, replacedBy: null }]);

        const result = reconcileContracts(local, incoming, defaults);
        expect(result.removals).toEqual([old]);
        expect(result.archivedMonths).toEqual(["2026-1"]);
        expect(reconcileContracts(local, incoming, { ...defaults, applyDeletions: false }).archivedMonths).toEqual([]);
    });

    it("reconhece a mudança na data de início nos dois sentidos", () => {
        const before = pkg([current], [month(4, current.key)]);
        const after = pkg([moved], [month(4, moved.key)], [{ key: current.key, replacedBy: "PJ:x" }, { key: "PJ:x", replacedBy: moved.key }]);

        const receiving = reconcileContracts(before, after, defaults);
        expect(receiving.renames).toMatchObject([{ from: current.key, to: moved.key }]);
        expect(buildSyncDiff(receiving.local, receiving.incoming).months[0].status).toBe("same");

        const outdated = reconcileContracts(after, before, defaults);
        expect(outdated.renames).toEqual([]);
        expect(outdated.incoming.contracts[0].key).toBe(moved.key);
    });
});

describe("buildSyncDiff", () => {
    it("trata nomes que só diferem por acento como iguais", () => {
        const diff = buildSyncDiff(pkg([current], [month(3, current.key, "Água")]), pkg([current], [month(3, current.key, "agua")]));
        expect(diff.months[0].status).toBe("same");
    });
});
