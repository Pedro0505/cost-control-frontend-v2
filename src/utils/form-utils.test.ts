import { describe, expect, it } from "vitest";
import { getAmountError, getPercentageError, parseDecimal } from "@/utils/form-utils";
import { pendingCents, RefundRow, resolveCostAmounts, toSharesPayload, unpaidOf, validateShares } from "@/utils/cost-share-utils";
import { validatePasswordForm } from "@/utils/password-form";

describe("parseDecimal", () => {
    it.each([
        ["1.234,56", 1234.56], ["1.500", 1500], ["1.234.567,8", 1234567.8], ["1,234.56", 1234.56],
        ["1500,00", 1500], ["12.5", 12.5], ["0.500", 0.5], ["1234.56", 1234.56], ["12,", 12]
    ])("lê %s como %d", (text, expected) => {
        expect(parseDecimal(text)).toBe(expected);
        expect(getAmountError(text)).toBeUndefined();
    });

    it.each(["1.23,4", "1.2.3", ".", "abc"])("recusa %s", text => {
        expect(getAmountError(text)).toBe("Valor inválido.");
    });

    it("trata vazio como não informado", () => {
        expect(parseDecimal(" ")).toBeNull();
    });
});

describe("porcentagem", () => {
    it("aceita só de 0 a 100", () => {
        expect(getPercentageError("12,5")).toBeUndefined();
        expect(getPercentageError("100,1")).toBeDefined();
    });
});

describe("divisão de gastos", () => {
    const share = (name: string, amount: string) => ({ key: name, person: { id: null, name }, amount, refunds: [] as RefundRow[] });

    it("soma a parte do usuário com a das outras pessoas", () => {
        expect(resolveCostAmounts("1.000,00", [share("Maria", "250,50")], "OWN")).toEqual({ totalCents: 125050, sharesCents: 25050, ownCents: 100000 });
    });

    it("recusa partes maiores que o total e pessoas repetidas", () => {
        expect(validateShares([share("Maria", "20")], 1000).valid).toBe(false);
        expect(validateShares([share("José", "1"), share("jose", "1")], 1000).valid).toBe(false);
        expect(validateShares([share("Maria", "10")], 1000).valid).toBe(true);
    });
});

describe("devoluções parciais", () => {
    const refund = (amount: string, anticipated = false): RefundRow => ({ key: amount, amount, date: "2026-12-23", anticipated });
    const row = (amount: string, refunds: RefundRow[]) => ({ key: "a", person: { id: 1, name: "João" }, amount, refunds });

    it("mantém o que já foi devolvido quando a dívida aumenta", () => {
        expect(pendingCents(row("280", [refund("200")]))).toBe(8000);
        expect(toSharesPayload([row("280", [refund("200", true)])])).toEqual([
            { personId: 1, amount: 280, refunds: [{ amount: 200, refundDate: "2026-12-23", anticipated: true }] }
        ]);
    });

    it("recusa devolução maior que a parte da pessoa, zerada ou sem valor", () => {
        expect(validateShares([row("100", [refund("60"), refund("50")])], 100000).rows.a.refunds).toBeDefined();
        expect(validateShares([row("100", [refund("0")])], 100000).valid).toBe(false);
        expect(validateShares([row("100", [refund("")])], 100000).incomplete).toBe(true);
        expect(validateShares([row("100", [refund("60"), refund("40")])], 100000).valid).toBe(true);
    });

    it("abate da fatura só o que foi antecipado", () => {
        const share = { id: 1, costId: 1, personId: 1, personName: "João", amount: 280, refundedAmount: 230, pendingAmount: 50, anticipatedAmount: 200, reimbursed: false, refunds: [] };
        expect(unpaidOf({ amount: 1080, paid: false, shares: [share] })).toBe(880);
        expect(unpaidOf({ amount: 1080, paid: true, shares: [share] })).toBe(0);
    });
});

describe("troca de senha", () => {
    it("exige senha atual, tamanho mínimo e confirmação igual", () => {
        expect(Object.keys(validatePasswordForm({ currentPassword: "", newPassword: "123", confirmation: "" }))).toEqual(["currentPassword", "newPassword"]);
        expect(validatePasswordForm({ currentPassword: "a", newPassword: "segredo1", confirmation: "segredo2" }).confirmation).toBeDefined();
        expect(validatePasswordForm({ currentPassword: "a", newPassword: "segredo1", confirmation: "segredo1" })).toEqual({});
    });
});
