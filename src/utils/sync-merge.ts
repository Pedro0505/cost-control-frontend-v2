import {
    ContractDiff,
    FieldChange,
    ItemDiff,
    MergeCategoryEntry,
    MergeChoice,
    MergeChoices,
    MergeContractEntry,
    MergeEntry,
    MergeField,
    MergeMonth,
    MergePlan,
    MergeSide,
    MergeSideSummary,
    SYNC_FORMAT,
    SYNC_VERSION,
    SyncCategory,
    SyncContract,
    SyncContractRename,
    SyncCost,
    SyncImportInput,
    SyncMonth,
    SyncPackage
} from "@/types/sync";
import { fromCents, toCents } from "@/utils/currency-utils";
import { coveredOnlyBy, reconcileContracts } from "@/utils/sync-contracts";
import {
    buildSyncDiff,
    contractLabel,
    costKey,
    diffCategories,
    incomeKey,
    monthKey,
    monthLabel,
    monthTotals,
    normalizeName,
    toNumber
} from "@/utils/sync-diff";

type Side = MergeSide;

const FAR_FUTURE = "9999-12-31";

const defaultChoice = (kind: MergeEntry<unknown>["kind"]): MergeChoice | undefined =>
    kind === "added" ? "phone" : kind === "removed" ? "computer" : undefined;

const isEmptyMonth = (month: SyncMonth) => month.incomes.length + month.costs.length + month.pjWorks.length === 0;

const withoutCategories = (data: SyncPackage): SyncPackage => ({
    ...data,
    months: data.months.map(month => ({ ...month, costs: month.costs.map(cost => ({ ...cost, category: undefined })) }))
});

const dropContracts = (data: SyncPackage, dropped: SyncContract[], kept: SyncContract[]): SyncPackage => {
    const keys = new Set(dropped.map(contract => contract.key));
    return {
        ...data,
        contracts: data.contracts.filter(contract => !keys.has(contract.key)),
        months: data.months
            .map(month => ({
                ...month,
                incomes: month.incomes.filter(income => !income.contractKey || !keys.has(income.contractKey)),
                costs: coveredOnlyBy(month, dropped, kept) ? [] : month.costs,
                pjWorks: month.pjWorks.filter(work => !keys.has(work.contractKey))
            }))
            .filter(month => !isEmptyMonth(month))
    };
};

export function percentageOf(incomeCents: number, percentage: string): string {
    const product = incomeCents * toCents(toNumber(percentage));
    const cents = Math.floor(product / 10000);
    const rest = product % 10000;
    const roundUp = rest > 5000 || (rest === 5000 && cents % 2 === 1);
    return fromCents(roundUp ? cents + 1 : cents).toFixed(2);
}

function planContracts(diffs: ContractDiff[], deletedOnComputer: Set<string>, deletedOnPhone: Set<string>, choices: MergeChoices) {
    const entries: MergeContractEntry[] = [];
    const kept: SyncContract[] = [];
    const dropped: SyncContract[] = [];

    diffs.forEach(diff => {
        if (diff.status === "same") {
            kept.push(diff.local!);
            return;
        }
        const id = `contract|${diff.key}`;
        const kind = diff.status === "added" ? "added" : diff.status === "local-only" ? "removed" : "changed";
        const deletedOn: Side | undefined = kind === "added" && deletedOnComputer.has(diff.key)
            ? "computer"
            : kind === "removed" && deletedOnPhone.has(diff.key) ? "phone" : undefined;
        const choice = choices[id] ?? deletedOn ?? defaultChoice(kind);
        entries.push({ id, kind, computer: diff.local, phone: diff.incoming, changes: diff.changes, choice, allowBoth: false, deletedOn });

        const chosen = choice === "phone" ? diff.incoming : diff.local;
        if (chosen) kept.push(chosen);
        else dropped.push((diff.local ?? diff.incoming)!);
    });

    return { entries, kept, dropped };
}

function planCategories(computer: SyncPackage, phone: SyncPackage, choices: MergeChoices) {
    const names = new Map<string, string>();
    const assigned = new Map<string, { description: string; computer?: string; phone?: string }>();

    const read = (categories: SyncCategory[] | null, side: Side) =>
        (categories ?? []).forEach(category => {
            const key = normalizeName(category.name);
            if (!names.has(key)) names.set(key, category.name.trim());
            category.descriptions.forEach(description => {
                const current = assigned.get(normalizeName(description)) ?? { description: description.trim() };
                assigned.set(normalizeName(description), { ...current, [side]: names.get(key)! });
            });
        });
    read(computer.categories, "computer");
    read(phone.categories, "phone");

    const entries: MergeCategoryEntry[] = [];
    const byDescription = new Map<string, string>();
    assigned.forEach((value, key) => {
        if (value.computer && value.phone && value.computer !== value.phone) {
            const id = `category|${key}`;
            const choice = choices[id];
            const changes: FieldChange[] = [{ label: "Categoria", from: value.computer, to: value.phone }];
            entries.push({ id, kind: "changed", description: value.description, computer: value.computer, phone: value.phone, changes, choice, allowBoth: false });
            byDescription.set(key, choice === "phone" ? value.phone : value.computer);
        } else {
            byDescription.set(key, (value.computer ?? value.phone)!);
        }
    });
    entries.sort((a, b) => a.description.localeCompare(b.description, "pt-BR"));

    const categories: SyncCategory[] = [...names.values()].map(name => ({
        name,
        descriptions: [...assigned].filter(([key]) => byDescription.get(key) === name).map(([, value]) => value.description)
    }));

    return { entries, byDescription, categories };
}

interface Picked<T> {
    item: T;
    side: Side;
}

interface FieldGroup {
    key: string;
    label: string;
    changes: FieldChange[];
}

interface Mixer<T> {
    fields: (diff: ItemDiff<T>) => FieldGroup[] | undefined;
    combine: (computer: T, phone: T, pick: (key: string) => Side) => Picked<T>;
}

const costFieldLabels = {
    value: "Valor",
    paid: "Pago",
    recurrent: "Recorrente",
    paymentDate: "Data de pagamento",
    shares: "Divisão"
} as const;

type CostField = keyof typeof costFieldLabels;

const costFieldOf = (label: string): CostField | undefined => {
    if (label === "Valor" || label === "Percentual") return "value";
    if (label === "Pago") return "paid";
    if (label === "Recorrente") return "recurrent";
    if (label === "Data de pagamento") return "paymentDate";
    if (label.startsWith("Divisão com ")) return "shares";
    return undefined;
};

const costMixer: Mixer<SyncCost> = {
    fields: ({ kind, changes }) => {
        if (kind !== "changed") return undefined;
        const keys = changes.map(change => costFieldOf(change.label));
        if (keys.some(key => key === undefined)) return undefined;
        const groups = (Object.keys(costFieldLabels) as CostField[])
            .map(key => ({ key, label: costFieldLabels[key], changes: changes.filter((_, index) => keys[index] === key) }))
            .filter(group => group.changes.length > 0);
        return groups.length > 1 ? groups : undefined;
    },
    combine: (computer, phone, pick) => {
        const from = (key: CostField) => (pick(key) === "phone" ? phone : computer);
        return {
            item: {
                ...computer,
                amount: from("value").amount,
                percentage: from("value").percentage,
                paid: from("paid").paid,
                recurrent: from("recurrent").recurrent,
                paymentDate: from("paymentDate").paymentDate,
                shares: from("shares").shares
            },
            side: pick("value")
        };
    }
};

const sideOf = (choice: MergeChoice | undefined): Side | undefined => (choice === "computer" || choice === "phone" ? choice : undefined);

export const isPending = (entry: MergeEntry<unknown>) =>
    !entry.choice || (entry.choice === "fields" && (entry.fields ?? []).some(field => !field.choice));

function planItems<T>(
    diffs: ItemDiff<T>[],
    prefix: string,
    keyOf: (item: T) => string,
    allowBoth: boolean,
    choices: MergeChoices,
    isDerived: (diff: ItemDiff<T>) => boolean = () => false,
    mixer?: Mixer<T>
) {
    const entries: MergeEntry<T>[] = [];
    const picked: Picked<T>[] = [];
    const seen = new Map<string, number>();

    diffs.forEach(diff => {
        if (diff.kind === "same" || isDerived(diff)) {
            picked.push({ item: diff.local!, side: "computer" });
            return;
        }
        const group = `${prefix}|${diff.kind}|${keyOf((diff.local ?? diff.incoming)!)}`;
        const position = seen.get(group) ?? 0;
        seen.set(group, position + 1);

        const id = `${group}|${position}`;
        const groups = mixer?.fields(diff);
        const fields: MergeField[] | undefined = groups?.map(field => ({
            id: `${id}#${field.key}`,
            label: field.label,
            changes: field.changes,
            choice: sideOf(choices[`${id}#${field.key}`])
        }));
        const stored = choices[id] === "fields" && !fields ? undefined : choices[id];
        const choice = stored ?? defaultChoice(diff.kind);
        entries.push({
            id,
            kind: diff.kind,
            computer: diff.local,
            phone: diff.incoming,
            changes: diff.changes,
            choice,
            allowBoth: allowBoth && diff.kind === "changed",
            ...(fields ? { fields } : {})
        });

        if (choice === "fields" && mixer && fields) {
            const pick = (key: string) => fields.find(field => field.id === `${id}#${key}`)?.choice ?? "computer";
            picked.push(mixer.combine(diff.local!, diff.incoming!, pick));
            return;
        }
        if (choice !== "phone" && diff.local) picked.push({ item: diff.local, side: "computer" });
        if ((choice === "phone" || choice === "both") && diff.incoming) picked.push({ item: diff.incoming, side: "phone" });
    });

    return { entries, picked };
}

function sideInput(
    side: SyncPackage,
    merged: SyncPackage,
    dropped: SyncContract[],
    renames: SyncContractRename[]
): { input: SyncImportInput; summary: MergeSideSummary } {
    const removed = dropped.filter(contract => side.contracts.some(own => own.key === contract.key));
    const removedKeys = new Set(removed.map(contract => contract.key));
    const diff = buildSyncDiff(withoutCategories(side), withoutCategories(merged));

    const archivedByContract = (month: SyncMonth) =>
        coveredOnlyBy(month, removed, merged.contracts)
        && month.incomes.every(income => income.contractKey !== null && removedKeys.has(income.contractKey));

    const emptied = side.months
        .filter(month => !merged.months.some(other => other.year === month.year && other.month === month.month))
        .filter(month => !archivedByContract(month))
        .map(month => ({ year: month.year, month: month.month, incomes: [], costs: [], pjWorks: [] }));

    const changed = diff.months.filter(month => month.status === "new" || month.status === "replace");

    return {
        input: {
            data: { ...merged, months: [...merged.months, ...emptied] },
            months: [...changed, ...emptied].map(({ year, month }) => ({ year, month })),
            updateContracts: true,
            deleteContracts: [...removedKeys],
            renameContracts: renames.map(({ from, to }) => ({ from, to }))
        },
        summary: diff.months.reduce(
            (total, month) => ({
                added: total.added + month.added,
                changed: total.changed + month.changed,
                removed: total.removed + month.removed
            }),
            { added: 0, changed: 0, removed: 0 }
        )
    };
}

function validateContracts(merged: SyncPackage, touched: Set<string>): string[] {
    const errors: string[] = [];
    const endOf = (contract: SyncContract) => contract.endDate ?? FAR_FUTURE;

    merged.contracts.forEach((contract, index) => {
        if (touched.has(contract.key)) {
            if (endOf(contract) < contract.initDate) {
                errors.push(`O contrato ${contractLabel(contract)} terminaria antes de começar. Escolha o outro lado desse contrato.`);
            }
            const outside = merged.months.filter(month =>
                month.incomes.some(income =>
                    income.contractKey === contract.key && (income.referenceDate < contract.initDate || income.referenceDate > endOf(contract))
                )
            );
            if (outside.length > 0) {
                errors.push(`O contrato ${contractLabel(contract)} ficaria com rendas fora do período em ${outside.map(m => monthLabel(m.year, m.month)).join(", ")}.`);
            }
        }
        merged.contracts.slice(index + 1)
            .filter(other => touched.has(contract.key) || touched.has(other.key))
            .filter(other => contract.initDate <= endOf(other) && other.initDate <= endOf(contract))
            .forEach(other => errors.push(
                `Os contratos ${contractLabel(contract)} e ${contractLabel(other)} ficariam ativos ao mesmo tempo. Remova um deles ou escolha o lado em que as datas não se cruzam.`
            ));
    });

    return errors;
}

const sameCategories = (a: SyncPackage, b: SyncPackage) => {
    const diff = diffCategories(a, b);
    return diff.newCategories.length + diff.reassigned.length === 0;
};

export function sameSyncData(a: SyncPackage, b: SyncPackage): boolean {
    const diff = buildSyncDiff(a, b);
    return diff.contracts.every(contract => contract.status === "same")
        && diff.months.every(month => month.status === "same")
        && sameCategories(a, b)
        && sameCategories(b, a);
}

export function mergeEntries(plan: MergePlan): MergeEntry<unknown>[] {
    return [...plan.contracts, ...plan.categories, ...plan.months.flatMap(monthEntries)];
}

export function monthEntries(month: MergeMonth): MergeEntry<unknown>[] {
    return [...month.incomes, ...month.costs, ...month.pjWorks];
}

export function planMerge(computerPackage: SyncPackage, phonePackage: SyncPackage, choices: MergeChoices): MergePlan {
    const options = { restoreDeleted: true, applyDeletions: false };
    const reconciled = reconcileContracts(computerPackage, phonePackage, options);
    const phoneRenames = reconcileContracts(phonePackage, computerPackage, options).renames;
    const computer = reconciled.local;
    const phone = reconciled.incoming;

    const { entries: contracts, kept, dropped } = planContracts(
        buildSyncDiff(computer, phone).contracts,
        new Set(reconciled.deletedHere.map(contract => contract.key)),
        new Set(reconciled.removals.map(contract => contract.key)),
        choices
    );
    const { entries: categories, byDescription, categories: mergedCategories } = planCategories(computer, phone, choices);

    const computerData = withoutCategories(dropContracts(computer, dropped, kept));
    const phoneData = withoutCategories(dropContracts(phone, dropped, kept));
    const findMonth = (data: SyncPackage, year: number, month: number) => data.months.find(m => m.year === year && m.month === month);

    const months: MergeMonth[] = [];
    const mergedMonths: SyncMonth[] = [];
    buildSyncDiff(computerData, phoneData).months.forEach(diff => {
        const prefix = monthKey(diff.year, diff.month);
        const incomes = planItems(diff.incomes, `income|${prefix}`, incomeKey, true, choices);
        const mergedIncomes = incomes.picked.map(({ item }) => item);
        const incomeCents = (items: SyncMonth["incomes"]) => items.reduce((sum, income) => sum + toCents(toNumber(income.amount)), 0);
        const total = incomeCents(mergedIncomes);
        const sideTotals: Record<Side, number> = {
            computer: incomeCents(findMonth(computer, diff.year, diff.month)?.incomes ?? []),
            phone: incomeCents(findMonth(phone, diff.year, diff.month)?.incomes ?? [])
        };
        const followsIncome = ({ kind, local, changes }: ItemDiff<SyncCost>) =>
            kind === "changed"
            && local!.calculationType === "PERCENTAGE"
            && sideTotals.computer !== sideTotals.phone
            && changes.every(change => change.label === "Valor");
        const costs = planItems(diff.costs, `cost|${prefix}`, costKey, true, choices, followsIncome, costMixer);
        const pjWorks = planItems(diff.pjWorks, `work|${prefix}`, work => work.contractKey, false, choices);

        const toMergedCost = ({ item, side }: Picked<SyncCost>): SyncCost => ({
            ...item,
            category: byDescription.get(normalizeName(item.description)) ?? null,
            amount: item.calculationType === "PERCENTAGE" && sideTotals[side] !== total ? percentageOf(total, item.percentage) : item.amount
        });

        const month: SyncMonth = {
            year: diff.year,
            month: diff.month,
            incomes: mergedIncomes,
            costs: costs.picked.map(toMergedCost),
            pjWorks: pjWorks.picked.map(({ item }) => item)
        };
        if (!isEmptyMonth(month)) mergedMonths.push(month);
        if (diff.status !== "same") {
            months.push({
                year: diff.year,
                month: diff.month,
                incomes: incomes.entries,
                costs: costs.entries,
                pjWorks: pjWorks.entries,
                unchanged: diff.unchanged,
                totals: monthTotals(month)
            });
        }
    });

    const people = new Map([...phone.people, ...computer.people].map(name => [normalizeName(name), name.trim()]));
    const merged: SyncPackage = {
        format: SYNC_FORMAT,
        version: SYNC_VERSION,
        source: "web",
        exportedAt: new Date().toISOString(),
        contracts: kept,
        people: [...people.values()],
        categories: mergedCategories,
        months: mergedMonths,
        deletedContracts: []
    };

    const computerSide = sideInput(computer, merged, dropped, reconciled.renames);
    const phoneSide = sideInput(phone, merged, dropped, phoneRenames);
    const touched = new Set([...contracts.map(entry => (entry.computer ?? entry.phone)!.key), ...[...reconciled.renames, ...phoneRenames].map(rename => rename.to)]);

    const plan: MergePlan = {
        contracts,
        categories,
        months,
        pending: 0,
        errors: validateContracts(merged, touched),
        equal: reconciled.renames.length + phoneRenames.length === 0 && sameSyncData(computer, phone),
        merged,
        computer: computerSide.input,
        phone: phoneSide.input,
        summary: { computer: computerSide.summary, phone: phoneSide.summary }
    };
    plan.pending = mergeEntries(plan).filter(isPending).length;
    return plan;
}
