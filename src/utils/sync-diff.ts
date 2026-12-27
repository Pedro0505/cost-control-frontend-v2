import {
    CategoryDiff,
    ContractDiff,
    FieldChange,
    ItemDiff,
    MonthDiff,
    MonthTotals,
    SYNC_FORMAT,
    SYNC_VERSION,
    SyncContract,
    SyncCost,
    SyncCostShare,
    SyncDiff,
    SyncIncome,
    SyncMonth,
    SyncPackage,
    SyncPjWork,
    SyncShareRefund
} from "@/types/sync";
import { normalizeCostDescriptionName } from "@/utils/cost-description-utils";
import { formatBRL, toCents } from "@/utils/currency-utils";
import { allMonths, formatDateString } from "@/utils/date-utils";

export const normalizeName = normalizeCostDescriptionName;

export const toNumber = (value: string | number | null | undefined) => Number(value ?? 0) || 0;

export const sameMoney = (a: string | number | null | undefined, b: string | number | null | undefined) =>
    toCents(toNumber(a)) === toCents(toNumber(b));

export const money = (value: string | number | null | undefined) => formatBRL(toNumber(value));

export const yesNo = (value: boolean | null | undefined) => (value ? "Sim" : "Não");

export const monthKey = (year: number, month: number) => `${year}-${month}`;

export const monthLabel = (year: number, month: number) => `${allMonths[month - 1]?.month_name ?? month} de ${year}`;

export const contractLabel = (contract: Pick<SyncContract, "type" | "initDate">) =>
    `${contract.type} desde ${formatDateString(contract.initDate)}`;

export const contractKeyLabel = (key: string | null) => {
    if (!key) return "Sem contrato";
    const [type, rest] = key.split(":");
    const date = rest?.split("#")[0] ?? "";
    return `${type} desde ${formatDateString(date)}`;
};

const text = (value: unknown) => (value === null || value === undefined ? "" : String(value));

const asString = (value: unknown, fallback = "0") => (value === null || value === undefined ? fallback : String(value));

const asNullableString = (value: unknown) => (value === null || value === undefined || value === "" ? null : String(value));

const refundsOf = (share: Pick<SyncCostShare, "amount" | "reimbursed" | "refunds">): SyncShareRefund[] =>
    share.refunds ?? (share.reimbursed ? [{ amount: share.amount, date: null, anticipated: false }] : []);

const refundText = (refund: SyncShareRefund) =>
    `${money(refund.amount)}${refund.date ? ` em ${formatDateString(refund.date)}` : ""}${refund.anticipated ? " (antecipado na fatura)" : ""}`;

const sameRefunds = (a: SyncCostShare, b: SyncCostShare) => {
    const keys = (share: SyncCostShare) => refundsOf(share).map(r => `${toCents(toNumber(r.amount))}|${r.date ?? ""}|${r.anticipated}`).sort().join(";");
    return keys(a) === keys(b);
};

export function parseSyncPackage(raw: string): SyncPackage {
    let json: Record<string, unknown>;
    try {
        json = JSON.parse(raw);
    } catch {
        throw new Error("O arquivo não é um JSON válido.");
    }

    if (json?.format !== SYNC_FORMAT) {
        if (json?.app === "cost-control-app") {
            throw new Error("Este é um backup completo do app. No celular, use a opção \"Sincronizar com o computador\" para gerar o arquivo de sincronização.");
        }
        throw new Error("O arquivo não é um pacote de sincronização do controle de custos.");
    }
    if (Number(json.version) > SYNC_VERSION) {
        throw new Error("O arquivo foi gerado por uma versão mais nova do sistema.");
    }

    const contracts = (Array.isArray(json.contracts) ? json.contracts : []) as Record<string, unknown>[];
    const months = (Array.isArray(json.months) ? json.months : []) as Record<string, unknown>[];
    const hasCategories = Array.isArray(json.categories);
    const categories = hasCategories ? (json.categories as Record<string, unknown>[]) : null;

    return {
        format: SYNC_FORMAT,
        version: Number(json.version),
        source: text(json.source),
        exportedAt: text(json.exportedAt),
        deletedContracts: Array.isArray(json.deletedContracts)
            ? (json.deletedContracts as Record<string, unknown>[]).map(d => ({ key: text(d.key), replacedBy: asNullableString(d.replacedBy) }))
            : null,
        people: (Array.isArray(json.people) ? json.people : []).map(text),
        categories: categories
            ? categories.map(c => ({
                name: text(c.name),
                descriptions: (Array.isArray(c.descriptions) ? c.descriptions : []).map(text)
            }))
            : null,
        contracts: contracts.map(c => ({
            key: text(c.key),
            type: text(c.type) === "PJ" ? "PJ" : "CLT",
            initDate: text(c.initDate),
            endDate: asNullableString(c.endDate),
            hourlyRate: asNullableString(c.hourlyRate),
            grossSalary: asNullableString(c.grossSalary),
            netSalary: asNullableString(c.netSalary)
        })),
        months: months.map(m => ({
            year: Number(m.year),
            month: Number(m.month),
            incomes: ((m.incomes ?? []) as Record<string, unknown>[]).map(i => ({
                description: text(i.description),
                amount: asString(i.amount),
                referenceDate: text(i.referenceDate),
                contractKey: asNullableString(i.contractKey),
                manualAmount: i.manualAmount === null || i.manualAmount === undefined ? null : Boolean(i.manualAmount)
            })),
            costs: ((m.costs ?? []) as Record<string, unknown>[]).map(c => ({
                description: text(c.description),
                ...(hasCategories ? { category: asNullableString(c.category) } : {}),
                amount: asString(c.amount),
                percentage: asString(c.percentage),
                calculationType: text(c.calculationType) === "PERCENTAGE" ? "PERCENTAGE" : "FIXED",
                paid: Boolean(c.paid),
                recurrent: Boolean(c.recurrent),
                shares: ((c.shares ?? []) as Record<string, unknown>[]).map(s => ({
                    person: text(s.person),
                    amount: asString(s.amount),
                    reimbursed: Boolean(s.reimbursed),
                    refunds: refundsOf({
                        amount: asString(s.amount),
                        reimbursed: Boolean(s.reimbursed),
                        refunds: Array.isArray(s.refunds)
                            ? (s.refunds as Record<string, unknown>[]).map(r => ({
                                amount: asString(r.amount),
                                date: asNullableString(r.date),
                                anticipated: Boolean(r.anticipated)
                            }))
                            : null
                    })
                })),
                paymentDate: asNullableString(c.paymentDate),
                ...(c.installment ? { installment: c.installment as SyncCost["installment"] } : {})
            })),
            pjWorks: ((m.pjWorks ?? []) as Record<string, unknown>[]).map(w => ({
                contractKey: text(w.contractKey),
                businessDays: Number(w.businessDays) || 0
            }))
        }))
    };
}

function pairItems<T>(
    local: T[],
    incoming: T[],
    key: (item: T) => string,
    equal: (a: T, b: T) => boolean,
    compare: (a: T, b: T) => FieldChange[]
): ItemDiff<T>[] {
    const groups = new Map<string, { local: T[]; incoming: T[] }>();
    const group = (k: string) => {
        let g = groups.get(k);
        if (!g) {
            g = { local: [], incoming: [] };
            groups.set(k, g);
        }
        return g;
    };
    local.forEach(item => group(key(item)).local.push(item));
    incoming.forEach(item => group(key(item)).incoming.push(item));

    const result: ItemDiff<T>[] = [];
    groups.forEach(({ local: l, incoming: i }) => {
        const restLocal = [...l];
        const restIncoming: T[] = [];
        i.forEach(item => {
            const index = restLocal.findIndex(candidate => equal(candidate, item));
            if (index >= 0) {
                result.push({ kind: "same", local: restLocal[index], incoming: item, changes: [] });
                restLocal.splice(index, 1);
            } else {
                restIncoming.push(item);
            }
        });
        const paired = Math.min(restLocal.length, restIncoming.length);
        for (let n = 0; n < paired; n++) {
            result.push({ kind: "changed", local: restLocal[n], incoming: restIncoming[n], changes: compare(restLocal[n], restIncoming[n]) });
        }
        restLocal.slice(paired).forEach(item => result.push({ kind: "removed", local: item, changes: [] }));
        restIncoming.slice(paired).forEach(item => result.push({ kind: "added", incoming: item, changes: [] }));
    });
    return result;
}

export const incomeKey = (income: SyncIncome) => `${normalizeName(income.description)}|${income.contractKey ?? ""}`;

function compareIncome(a: SyncIncome, b: SyncIncome): FieldChange[] {
    const changes: FieldChange[] = [];
    if (a.description.trim() !== b.description.trim()) changes.push({ label: "Descrição", from: a.description, to: b.description });
    if (!sameMoney(a.amount, b.amount)) changes.push({ label: "Valor", from: money(a.amount), to: money(b.amount) });
    if (a.referenceDate !== b.referenceDate) changes.push({ label: "Data", from: formatDateString(a.referenceDate), to: formatDateString(b.referenceDate) });
    if (a.manualAmount !== null && b.manualAmount !== null && a.manualAmount !== b.manualAmount) {
        changes.push({ label: "Valor informado à mão", from: yesNo(a.manualAmount), to: yesNo(b.manualAmount) });
    }
    return changes;
}

export const costKey = (cost: SyncCost) => `${normalizeName(cost.description)}|${cost.calculationType}`;

export const shareText = (share: SyncCostShare) => {
    const refunds = refundsOf(share);
    return `${money(share.amount)}${refunds.length > 0 ? `, devolveu ${refunds.map(refundText).join(" + ")}` : ""}`;
};

function compareShares(a: SyncCostShare[], b: SyncCostShare[]): FieldChange[] {
    const changes: FieldChange[] = [];
    const before = new Map(a.map(s => [normalizeName(s.person), s]));
    const after = new Map(b.map(s => [normalizeName(s.person), s]));
    before.forEach((share, key) => {
        const next = after.get(key);
        if (!next) changes.push({ label: `Divisão com ${share.person}`, from: shareText(share), to: "removida" });
        else if (!sameMoney(share.amount, next.amount) || !sameRefunds(share, next)) {
            changes.push({ label: `Divisão com ${next.person}`, from: shareText(share), to: shareText(next) });
        }
    });
    after.forEach((share, key) => {
        if (!before.has(key)) changes.push({ label: `Divisão com ${share.person}`, from: "nenhuma", to: shareText(share) });
    });
    return changes;
}

const paymentDateText = (date: string | null | undefined) => (date ? formatDateString(date) : "no mês do gasto");

function compareCost(a: SyncCost, b: SyncCost): FieldChange[] {
    const changes: FieldChange[] = [];
    if (b.category !== undefined && normalizeName(a.category ?? "") !== normalizeName(b.category ?? "")) {
        changes.push({ label: "Categoria", from: a.category ?? "sem categoria", to: b.category ?? "sem categoria" });
    }
    if (!sameMoney(a.amount, b.amount)) changes.push({ label: "Valor", from: money(a.amount), to: money(b.amount) });
    if (a.calculationType === "PERCENTAGE" && !sameMoney(a.percentage, b.percentage)) {
        changes.push({ label: "Percentual", from: `${toNumber(a.percentage)}%`, to: `${toNumber(b.percentage)}%` });
    }
    if (a.paid !== b.paid) changes.push({ label: "Pago", from: yesNo(a.paid), to: yesNo(b.paid) });
    if (a.recurrent !== b.recurrent) changes.push({ label: "Recorrente", from: yesNo(a.recurrent), to: yesNo(b.recurrent) });
    if ((a.paymentDate ?? null) !== (b.paymentDate ?? null)) {
        changes.push({ label: "Data de pagamento", from: paymentDateText(a.paymentDate), to: paymentDateText(b.paymentDate) });
    }
    return [...changes, ...compareShares(a.shares, b.shares)];
}

const comparePjWork = (a: SyncPjWork, b: SyncPjWork): FieldChange[] =>
    a.businessDays === b.businessDays ? [] : [{ label: "Dias úteis", from: String(a.businessDays), to: String(b.businessDays) }];

function compareContract(a: SyncContract, b: SyncContract): FieldChange[] {
    const changes: FieldChange[] = [];
    if (a.endDate !== b.endDate) {
        changes.push({
            label: "Fim do contrato",
            from: a.endDate ? formatDateString(a.endDate) : "sem fim",
            to: b.endDate ? formatDateString(b.endDate) : "sem fim"
        });
    }
    if (a.type === "PJ" && !sameMoney(a.hourlyRate, b.hourlyRate)) changes.push({ label: "Valor por hora", from: money(a.hourlyRate), to: money(b.hourlyRate) });
    if (a.type === "CLT" && !sameMoney(a.grossSalary, b.grossSalary)) changes.push({ label: "Salário bruto", from: money(a.grossSalary), to: money(b.grossSalary) });
    if (a.type === "CLT" && !sameMoney(a.netSalary, b.netSalary)) changes.push({ label: "Salário líquido", from: money(a.netSalary), to: money(b.netSalary) });
    return changes;
}

export function monthTotals(month?: SyncMonth): MonthTotals {
    const income = (month?.incomes ?? []).reduce((sum, i) => sum + toCents(toNumber(i.amount)), 0);
    const expense = (month?.costs ?? []).reduce((sum, c) => sum + toCents(toNumber(c.amount)), 0);
    const receivable = (month?.costs ?? []).reduce(
        (sum, c) => sum + c.shares.reduce((s, share) => s + toCents(toNumber(share.amount)), 0),
        0
    );
    return { income: income / 100, expense: expense / 100, receivable: receivable / 100, balance: (income - expense) / 100 };
}

const kindOrder = { added: 0, changed: 1, removed: 2, same: 3 };

function sortDiffs<T>(diffs: ItemDiff<T>[], label: (item: T) => string): ItemDiff<T>[] {
    return [...diffs].sort((a, b) => {
        const byKind = kindOrder[a.kind] - kindOrder[b.kind];
        if (byKind !== 0) return byKind;
        return label((a.incoming ?? a.local)!).localeCompare(label((b.incoming ?? b.local)!), "pt-BR");
    });
}

function diffMonth(local: SyncMonth | undefined, incoming: SyncMonth | undefined, year: number, month: number): MonthDiff {
    const incomes = sortDiffs(
        pairItems(local?.incomes ?? [], incoming?.incomes ?? [], incomeKey, (a, b) => compareIncome(a, b).length === 0, compareIncome),
        i => i.description
    );
    const costs = sortDiffs(
        pairItems(local?.costs ?? [], incoming?.costs ?? [], costKey, (a, b) => compareCost(a, b).length === 0, compareCost),
        c => c.description
    );
    const pjWorks = sortDiffs(
        pairItems(local?.pjWorks ?? [], incoming?.pjWorks ?? [], w => w.contractKey, (a, b) => a.businessDays === b.businessDays, comparePjWork),
        w => w.contractKey
    );

    const all = [...incomes, ...costs, ...pjWorks];
    const count = (kind: string) => all.filter(d => d.kind === kind).length;
    const added = count("added");
    const removed = count("removed");
    const changed = count("changed");

    const status = !incoming ? "local-only" : !local ? "new" : added + removed + changed === 0 ? "same" : "replace";

    return {
        year,
        month,
        status,
        incomes,
        costs,
        pjWorks,
        before: monthTotals(local),
        after: monthTotals(incoming ?? local),
        added,
        removed,
        changed,
        unchanged: count("same")
    };
}

export function buildSyncDiff(local: SyncPackage, incoming: SyncPackage): SyncDiff {
    const localContracts = new Map(local.contracts.map(c => [c.key, c]));
    const incomingContracts = new Map(incoming.contracts.map(c => [c.key, c]));

    const contracts: ContractDiff[] = [];
    incomingContracts.forEach((contract, key) => {
        const current = localContracts.get(key);
        if (!current) contracts.push({ key, status: "added", incoming: contract, changes: [] });
        else {
            const changes = compareContract(current, contract);
            contracts.push({ key, status: changes.length ? "changed" : "same", local: current, incoming: contract, changes });
        }
    });
    localContracts.forEach((contract, key) => {
        if (!incomingContracts.has(key)) contracts.push({ key, status: "local-only", local: contract, changes: [] });
    });
    contracts.sort((a, b) => ((a.incoming ?? a.local)!.initDate).localeCompare((b.incoming ?? b.local)!.initDate));

    const localMonths = new Map(local.months.map(m => [monthKey(m.year, m.month), m]));
    const incomingMonths = new Map(incoming.months.map(m => [monthKey(m.year, m.month), m]));
    const keys = new Set([...localMonths.keys(), ...incomingMonths.keys()]);

    const months = [...keys]
        .map(key => {
            const [year, month] = key.split("-").map(Number);
            return diffMonth(localMonths.get(key), incomingMonths.get(key), year, month);
        })
        .sort((a, b) => b.year * 100 + b.month - (a.year * 100 + a.month));

    return { contracts, months, newPeople: findNewPeople(local, incoming.months), categories: diffCategories(local, incoming) };
}

export function diffCategories(local: SyncPackage, incoming: SyncPackage): CategoryDiff {
    if (!incoming.categories) return { newCategories: [], reassigned: [] };
    const localCategories = local.categories ?? [];
    const knownCategories = new Set(localCategories.map(c => normalizeName(c.name)));
    const localByDescription = new Map<string, string>();
    localCategories.forEach(c => c.descriptions.forEach(d => localByDescription.set(normalizeName(d), c.name)));

    const newCategories = incoming.categories
        .filter(c => !knownCategories.has(normalizeName(c.name)))
        .map(c => c.name.trim());

    const reassigned = incoming.categories.flatMap(c =>
        c.descriptions
            .filter(d => normalizeName(localByDescription.get(normalizeName(d)) ?? "") !== normalizeName(c.name))
            .map(d => ({ description: d.trim(), from: localByDescription.get(normalizeName(d)) ?? null, to: c.name.trim() }))
    ).sort((a, b) => a.description.localeCompare(b.description, "pt-BR"));

    return { newCategories: newCategories.sort((a, b) => a.localeCompare(b, "pt-BR")), reassigned };
}

export function findNewPeople(local: SyncPackage, incomingMonths: SyncMonth[]): string[] {
    const known = new Set(local.people.map(normalizeName));
    local.months.forEach(m => m.costs.forEach(c => c.shares.forEach(s => known.add(normalizeName(s.person)))));
    const found = new Map<string, string>();
    incomingMonths.forEach(m =>
        m.costs.forEach(c =>
            c.shares.forEach(s => {
                const key = normalizeName(s.person);
                if (!known.has(key) && !found.has(key)) found.set(key, s.person.trim());
            })
        )
    );
    return [...found.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

export function sourceLabel(source: string) {
    if (source === "app") return "App do celular";
    if (source === "web") return "Sistema do computador";
    return "Origem desconhecida";
}

export function syncFileName(source: string, date = new Date()) {
    const pad = (n: number) => String(n).padStart(2, "0");
    const stamp = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}`;
    return `controle-financas-sync-${source === "app" ? "celular" : "computador"}-${stamp}.json`;
}
