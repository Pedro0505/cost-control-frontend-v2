import { describe, expect, it } from "vitest";
import { MergeChoice, MergeChoices, SyncContract, SyncCost, SyncDeletedContract, SyncImportInput, SyncMonth, SyncPackage } from "@/types/sync";
import { mergeEntries, percentageOf, planMerge, sameSyncData } from "@/utils/sync-merge";
import { monthKey } from "@/utils/sync-diff";

const contract = (initDate: string, endDate: string | null = null, hourlyRate = "10.00"): SyncContract =>
    ({ key: `PJ:${initDate}`, type: "PJ", initDate, endDate, hourlyRate, grossSalary: null, netSalary: null });

const cost = (description: string, amount: string, extra: Partial<SyncCost> = {}): SyncCost =>
    ({ description, category: null, amount, percentage: "0.00", calculationType: "FIXED", paid: false, recurrent: false, shares: [], ...extra });

const month = (value: number, contractKey: string | null, costs: SyncCost[], income = "1000.00"): SyncMonth => ({
    year: 2026,
    month: value,
    incomes: [{ description: "Renda", amount: income, referenceDate: `2026-0${value}-05`, contractKey, manualAmount: null }],
    costs,
    pjWorks: []
});

const pkg = (contracts: SyncContract[], months: SyncMonth[], extra: Partial<SyncPackage> = {}): SyncPackage =>
    ({ format: "cost-control-sync", version: 2, source: "web", exportedAt: "", contracts, people: [], categories: [], months, deletedContracts: [], ...extra });

const deleted = (key: string, replacedBy: string | null = null): SyncDeletedContract => ({ key, replacedBy });

const choose = (computer: SyncPackage, phone: SyncPackage, pick: (id: string) => MergeChoice | undefined): MergeChoices =>
    Object.fromEntries(
        mergeEntries(planMerge(computer, phone, {}))
            .map(entry => [entry.id, pick(entry.id)] as const)
            .filter((entry): entry is readonly [string, MergeChoice] => entry[1] !== undefined)
    );

const applyInput = (side: SyncPackage, input: SyncImportInput): SyncPackage => {
    const renames = new Map(input.renameContracts.map(({ from, to }) => [from, to]));
    const removed = new Set(input.deleteContracts);
    input.deleteContracts.forEach(key => expect(input.data.contracts.some(c => c.key === key)).toBe(false));
    const selected = new Set(input.months.map(m => monthKey(m.year, m.month)));
    const covers = (c: SyncContract, m: SyncMonth) => {
        const ym = `${m.year}-${String(m.month).padStart(2, "0")}`;
        return c.initDate.slice(0, 7) <= ym && (!c.endDate || c.endDate.slice(0, 7) >= ym);
    };
    const gone = side.contracts.filter(c => removed.has(c.key));
    const categoryOf = new Map(input.data.categories!.flatMap(c => c.descriptions.map(d => [d.toLowerCase(), c.name] as const)));

    const untouched = side.months
        .filter(m => !selected.has(monthKey(m.year, m.month)))
        .map(m => ({
            ...m,
            incomes: m.incomes
                .map(i => ({ ...i, contractKey: i.contractKey ? renames.get(i.contractKey) ?? i.contractKey : null }))
                .filter(i => !i.contractKey || !removed.has(i.contractKey)),
            costs: gone.some(c => covers(c, m)) && !input.data.contracts.some(c => covers(c, m)) ? [] : m.costs
        }));
    const replaced = input.data.months.filter(m => selected.has(monthKey(m.year, m.month)));
    return {
        ...side,
        contracts: input.data.contracts,
        categories: input.data.categories,
        months: [...untouched, ...replaced]
            .filter(m => m.incomes.length + m.costs.length + m.pjWorks.length > 0)
            .map(m => ({ ...m, costs: m.costs.map(c => ({ ...c, category: categoryOf.get(c.description.toLowerCase()) ?? null })) }))
    };
};

const expectEqualSides = (computer: SyncPackage, phone: SyncPackage, choices: MergeChoices) => {
    const plan = planMerge(computer, phone, choices);
    expect(plan.pending).toBe(0);
    const left = applyInput(computer, plan.computer);
    const right = applyInput(phone, plan.phone);
    expect(sameSyncData(left, right)).toBe(true);
    expect(sameSyncData(left, plan.merged)).toBe(true);
    return plan;
};

const current = contract("2026-01-01");

describe("planMerge", () => {
    const computer = pkg([current], [month(3, current.key, [cost("Água", "50.00"), cost("Luz", "80.00"), cost("Mercado", "300.00")])]);
    const phone = pkg([current], [month(3, current.key, [cost("Água", "50.00"), cost("Luz", "95.00"), cost("Farmácia", "40.00")])]);
    const names = (data: SyncPackage) => data.months[0].costs.map(c => `${c.description} ${c.amount}`).sort();

    it("mantém o que só existe de um lado e exige escolha no conflito", () => {
        const plan = planMerge(computer, phone, {});
        expect(plan.pending).toBe(1);
        expect(plan.months[0].costs.map(c => [c.kind, c.choice])).toEqual([["added", "phone"], ["changed", undefined], ["removed", "computer"]]);
    });

    it("mistura escolhas dos dois lados e deixa ambos iguais", () => {
        const choices = choose(computer, phone, id => (id.includes("luz") ? "phone" : id.includes("mercado") ? "phone" : undefined));
        expect(names(expectEqualSides(computer, phone, choices).merged)).toEqual(["Farmácia 40.00", "Luz 95.00", "Água 50.00"]);
    });

    it("aceita ficar com as duas versões de um conflito", () => {
        const choices = choose(computer, phone, id => (id.includes("luz") ? "both" : undefined));
        expect(names(expectEqualSides(computer, phone, choices).merged)).toContain("Luz 80.00");
        expect(names(planMerge(computer, phone, choices).merged)).toContain("Luz 95.00");
    });

    it("escolher um lado inteiro só grava no outro", () => {
        const plan = expectEqualSides(computer, phone, choose(computer, phone, () => "computer"));
        expect(plan.computer.months).toEqual([]);
        expect(plan.phone.months).toEqual([{ year: 2026, month: 3 }]);
    });

    it("esvazia o mês quando tudo nele é descartado", () => {
        const withExtra = pkg([current], [...phone.months, month(4, current.key, [cost("Extra", "10.00")])]);
        const plan = expectEqualSides(computer, withExtra, choose(computer, withExtra, () => "computer"));
        expect(plan.merged.months.map(m => m.month)).toEqual([3]);
        expect(plan.phone.months).toContainEqual({ year: 2026, month: 4 });
    });

    it("o gasto percentual acompanha a renda escolhida, sem pedir escolha", () => {
        const percentage = (amount: string) => cost("Reserva", amount, { calculationType: "PERCENTAGE", percentage: "10.00" });
        const left = pkg([current], [month(3, current.key, [percentage("100.00")], "1000.00")]);
        const right = pkg([current], [month(3, current.key, [percentage("200.00")], "2000.00")]);
        const amountWith = (choice: MergeChoice) =>
            expectEqualSides(left, right, choose(left, right, () => choice)).merged.months[0].costs[0].amount;
        expect(planMerge(left, right, {}).months[0].costs).toEqual([]);
        expect([amountWith("computer"), amountWith("phone"), amountWith("both")]).toEqual(["100.00", "200.00", "300.00"]);
    });

    it("junta categorias e pergunta quando a mesma descrição tem duas", () => {
        const left = { ...computer, categories: [{ name: "Casa", descriptions: ["Água", "Luz"] }] };
        const right = { ...phone, categories: [{ name: "Contas", descriptions: ["Água"] }, { name: "Saúde", descriptions: ["Farmácia"] }] };
        expect(planMerge(left, right, {}).pending).toBe(2);
        const plan = expectEqualSides(left, right, choose(left, right, id => (id.startsWith("category") || id.includes("luz") ? "phone" : undefined)));
        const categoryOf = (name: string) => plan.merged.months[0].costs.find(c => c.description === name)!.category;
        expect([categoryOf("Água"), categoryOf("Luz"), categoryOf("Farmácia")]).toEqual(["Contas", "Casa", "Saúde"]);
    });
});

describe("merge por campo", () => {
    const share = (person: string, amount: string) => ({ person, amount, reimbursed: false });
    const computer = pkg([current], [month(3, current.key, [cost("Contadora", "300.00", { paymentDate: "2026-04-15" }), cost("Água", "50.00")])]);
    const phone = pkg([current], [month(3, current.key, [cost("Contadora", "350.00", { paymentDate: null }), cost("Água", "60.00")])]);
    const contadora = (plan: ReturnType<typeof planMerge>) => plan.months[0].costs.find(entry => entry.computer?.description === "Contadora")!;
    const agua = planMerge(computer, phone, {}).months[0].costs.find(entry => entry.computer?.description === "Água")!.id;

    it("oferece campos só quando o gasto difere em mais de um campo", () => {
        const plan = planMerge(computer, phone, {});
        expect(contadora(plan).fields?.map(field => field.label)).toEqual(["Valor", "Data de pagamento"]);
        expect(plan.months[0].costs.find(entry => entry.computer?.description === "Água")!.fields).toBeUndefined();
    });

    it("junta o valor do celular com a data do computador", () => {
        const id = contadora(planMerge(computer, phone, {})).id;
        const choices: MergeChoices = { [id]: "fields", [`${id}#value`]: "phone", [`${id}#paymentDate`]: "computer", [agua]: "computer" };
        const merged = expectEqualSides(computer, phone, choices).merged.months[0].costs.find(c => c.description === "Contadora")!;
        expect([merged.amount, merged.paymentDate]).toEqual(["350.00", "2026-04-15"]);
    });

    it("fica pendente até cada campo ter um lado", () => {
        const id = contadora(planMerge(computer, phone, {})).id;
        const others = { [agua]: "computer" } as MergeChoices;
        expect(planMerge(computer, phone, { ...others, [id]: "fields", [`${id}#value`]: "phone" }).pending).toBe(1);
        expect(planMerge(computer, phone, { ...others, [id]: "fields", [`${id}#value`]: "phone", [`${id}#paymentDate`]: "phone" }).pending).toBe(0);
    });

    it("escolher um lado inteiro depois ignora as escolhas por campo", () => {
        const id = contadora(planMerge(computer, phone, {})).id;
        const choices: MergeChoices = { [id]: "computer", [`${id}#value`]: "phone", [agua]: "computer" };
        const merged = expectEqualSides(computer, phone, choices).merged.months[0].costs.find(c => c.description === "Contadora")!;
        expect([merged.amount, merged.paymentDate]).toEqual(["300.00", "2026-04-15"]);
    });

    it("leva a divisão inteira do lado escolhido", () => {
        const left = pkg([current], [month(3, current.key, [cost("Mercado", "200.00", { paid: true, shares: [share("Ana", "50.00")] })])]);
        const right = pkg([current], [month(3, current.key, [cost("Mercado", "200.00", { paid: false, shares: [share("Ana", "80.00"), share("Bia", "20.00")] })])]);
        const entry = planMerge(left, right, {}).months[0].costs[0];
        expect(entry.fields?.map(field => [field.label, field.changes.length])).toEqual([["Pago", 1], ["Divisão", 2]]);
        const merged = expectEqualSides(left, right, { [entry.id]: "fields", [`${entry.id}#paid`]: "computer", [`${entry.id}#shares`]: "phone" }).merged.months[0].costs[0];
        expect([merged.paid, merged.shares.map(s => `${s.person} ${s.amount}`)]).toEqual([true, ["Ana 80.00", "Bia 20.00"]]);
    });

    it("recalcula o percentual pela renda do lado escolhido no valor", () => {
        const percentage = (value: string, paid: boolean) => cost("Reserva", "0.00", { calculationType: "PERCENTAGE", percentage: value, paid });
        const left = pkg([current], [month(3, current.key, [percentage("10.00", true)], "1000.00")]);
        const right = pkg([current], [month(3, current.key, [percentage("20.00", false)], "1000.00")]);
        const entry = planMerge(left, right, {}).months[0].costs[0];
        const merged = expectEqualSides(left, right, { [entry.id]: "fields", [`${entry.id}#value`]: "phone", [`${entry.id}#paid`]: "computer" }).merged.months[0].costs[0];
        expect([merged.percentage, merged.paid]).toEqual(["20.00", true]);
    });
});

describe("contratos no merge", () => {
    const old = contract("2026-01-01", "2026-02-28");
    const next = contract("2026-03-01");
    const full = pkg([old, next], [month(1, old.key, [cost("Água", "50.00")]), month(3, next.key, [])]);

    it("respeita por padrão o contrato apagado do outro lado", () => {
        const phone = pkg([next], [month(3, next.key, [])], { deletedContracts: [deleted(old.key)] });
        const plan = expectEqualSides(full, phone, {});
        expect(plan.contracts[0]).toMatchObject({ choice: "phone", deletedOn: "phone" });
        expect(plan.computer.deleteContracts).toEqual([old.key]);
        expect(plan.computer.months).toEqual([]);
        expect(plan.merged.months.map(m => m.month)).toEqual([3]);
    });

    it("permite manter o contrato apagado e leva os meses dele de volta", () => {
        const phone = pkg([next], [month(3, next.key, [])], { deletedContracts: [deleted(old.key)] });
        const plan = expectEqualSides(full, phone, { [`contract|${old.key}`]: "computer" });
        expect(plan.phone.months).toEqual([{ year: 2026, month: 1 }]);
        expect(plan.computer.months).toEqual([]);
    });

    it("recalcula o gasto percentual do mês que perde a renda de um contrato removido", () => {
        const ending = contract("2026-01-01", "2026-03-10");
        const starting = contract("2026-03-11");
        const reserve = cost("Reserva", "300.00", { calculationType: "PERCENTAGE", percentage: "10.00" });
        const own = month(3, starting.key, [reserve], "1000.00");
        own.incomes = [{ ...own.incomes[0], referenceDate: "2026-03-15" }, { ...own.incomes[0], description: "Antiga", amount: "2000.00", contractKey: ending.key }];
        const left = pkg([ending, starting], [own]);
        const right = pkg([starting], [month(4, starting.key, [])]);
        const plan = expectEqualSides(left, right, { [`contract|${ending.key}`]: "phone" });
        expect(plan.merged.months.find(m => m.month === 3)!.costs[0].amount).toBe("100.00");
    });

    it("acompanha a mudança na data de início feita em qualquer lado", () => {
        const moved = contract("2026-02-01");
        const before = pkg([next], [month(4, next.key, [])]);
        const after = pkg([moved], [month(4, moved.key, [])], { deletedContracts: [deleted(next.key, moved.key)] });

        const phoneOutdated = expectEqualSides(after, before, {});
        expect(phoneOutdated.phone.renameContracts).toEqual([{ from: next.key, to: moved.key }]);
        expect(phoneOutdated.equal).toBe(false);
        const computerOutdated = expectEqualSides(before, after, {});
        expect(computerOutdated.computer.renameContracts).toEqual([{ from: next.key, to: moved.key }]);
        expect(computerOutdated.phone.renameContracts).toEqual([]);
    });

    it("bloqueia combinações que deixariam contratos sobrepostos ou rendas fora do período", () => {
        const open = contract("2026-01-01");
        const left = pkg([old, next], [month(3, next.key, [])]);
        const right = pkg([open], [month(3, open.key, [])]);
        const overlapping = planMerge(left, right, { [`contract|${old.key}`]: "phone" });
        expect(overlapping.errors.some(e => e.includes("ao mesmo tempo"))).toBe(true);

        const outside = planMerge(left, right, { [`contract|${old.key}`]: "computer", [`contract|${next.key}`]: "phone" });
        expect(outside.errors.some(e => e.includes("fora do período"))).toBe(true);
    });
});

describe("percentageOf", () => {
    it("arredonda o meio centavo para o par, como o servidor", () => {
        expect(percentageOf(10050, "10.00")).toBe("10.05");
        expect(percentageOf(1005, "10.00")).toBe("1.00");
        expect(percentageOf(1015, "10.00")).toBe("1.02");
    });
});
