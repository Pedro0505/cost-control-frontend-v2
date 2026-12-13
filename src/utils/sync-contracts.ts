import { SyncContract, SyncDeletedContract, SyncMonth, SyncPackage, SyncReconciliation } from "@/types/sync";

const monthKeyOf = (month: SyncMonth) => `${month.year}-${month.month}`;

const resolveKey = (deleted: Map<string, SyncDeletedContract>, key: string): string | null => {
    const seen = new Set<string>();
    let current: string | null = key;
    while (current !== null && deleted.has(current) && !seen.has(current)) {
        seen.add(current);
        current = deleted.get(current)!.replacedBy;
    }
    return current;
};

const coversMonth = (contract: SyncContract, month: SyncMonth) => {
    const prefix = `${month.year}-${String(month.month).padStart(2, "0")}`;
    return contract.initDate.slice(0, 7) <= prefix && (!contract.endDate || contract.endDate.slice(0, 7) >= prefix);
};

export const coveredOnlyBy = (month: SyncMonth, removed: SyncContract[], remaining: SyncContract[]) =>
    removed.some(contract => coversMonth(contract, month)) && !remaining.some(contract => coversMonth(contract, month));

const rekeyMonths = (months: SyncMonth[], from: string, to: string): SyncMonth[] =>
    months.map(month => ({
        ...month,
        incomes: month.incomes.map(income => (income.contractKey === from ? { ...income, contractKey: to } : income)),
        pjWorks: month.pjWorks.map(work => (work.contractKey === from ? { ...work, contractKey: to } : work))
    }));

const rekeyContract = (data: SyncPackage, from: string, target: SyncContract): SyncPackage => ({
    ...data,
    contracts: data.contracts.map(contract => (contract.key === from ? { ...contract, key: target.key, initDate: target.initDate } : contract)),
    months: rekeyMonths(data.months, from, target.key)
});

const withoutContracts = (data: SyncPackage, removed: SyncContract[], otherContracts: SyncContract[]): SyncPackage => {
    const keys = new Set(removed.map(contract => contract.key));
    const contracts = data.contracts.filter(contract => !keys.has(contract.key));
    return {
        ...data,
        contracts,
        months: data.months
            .filter(month => !coveredOnlyBy(month, removed, [...contracts, ...otherContracts]))
            .map(month => ({
                ...month,
                incomes: month.incomes.filter(income => !income.contractKey || !keys.has(income.contractKey)),
                pjWorks: month.pjWorks.filter(work => !keys.has(work.contractKey))
            }))
    };
};

export function reconcileContracts(
    localPackage: SyncPackage,
    incomingPackage: SyncPackage,
    options: { restoreDeleted: boolean; applyDeletions: boolean }
): SyncReconciliation {
    let local = localPackage;
    let incoming = incomingPackage;
    const deletedLocally = new Map((local.deletedContracts ?? []).map(entry => [entry.key, entry]));
    const deletedRemotely = new Map((incoming.deletedContracts ?? []).map(entry => [entry.key, entry]));
    const deletedHere: SyncContract[] = [];
    const removals: SyncContract[] = [];
    const renames: SyncReconciliation["renames"] = [];
    const find = (data: SyncPackage, key: string) => data.contracts.find(contract => contract.key === key);

    for (const contract of incomingPackage.contracts) {
        if (!deletedLocally.has(contract.key) || find(local, contract.key)) continue;
        const key = resolveKey(deletedLocally, contract.key);
        const target = key === null ? undefined : find(local, key);
        if (key === null) deletedHere.push(contract);
        else if (target && target.type === contract.type && !find(incoming, target.key)) incoming = rekeyContract(incoming, contract.key, target);
    }

    for (const contract of localPackage.contracts) {
        if (!deletedRemotely.has(contract.key) || find(incoming, contract.key)) continue;
        const key = resolveKey(deletedRemotely, contract.key);
        const target = key === null ? undefined : find(incoming, key);
        if (key === null) removals.push(contract);
        else if (target && target.type === contract.type && !find(local, target.key)) {
            local = rekeyContract(local, contract.key, target);
            renames.push({ from: contract.key, to: target.key, previousInitDate: contract.initDate });
        }
    }

    const removedKeys = new Set(options.applyDeletions ? removals.map(contract => contract.key) : []);
    const remainingLocal = local.contracts.filter(contract => !removedKeys.has(contract.key));
    if (!options.restoreDeleted && deletedHere.length > 0) incoming = withoutContracts(incoming, deletedHere, remainingLocal);

    const incomingMonths = new Set(incoming.months.map(monthKeyOf));
    const applied = removals.filter(contract => removedKeys.has(contract.key));
    const archivedMonths = local.months
        .filter(month => !incomingMonths.has(monthKeyOf(month)) && coveredOnlyBy(month, applied, [...remainingLocal, ...incoming.contracts]))
        .map(monthKeyOf);

    return { local, incoming, renames, removals, deletedHere, archivedMonths };
}
