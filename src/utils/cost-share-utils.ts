import { Cost } from "@/types/cost";
import { CostShare, CostShareInput, CostSharePersonSelection } from "@/types/cost-share";
import { parseDecimal, todayIsoDate } from "@/utils/form-utils";
import { formatBRL, fromCents, toCents } from "@/utils/currency-utils";
import { cleanCostDescriptionName, normalizeCostDescriptionName } from "@/utils/cost-description-utils";

export type AmountMode = "TOTAL" | "OWN";

export interface RefundRow {
    key: string;
    amount: string;
    date: string;
    anticipated: boolean;
}

export interface ShareRow {
    key: string;
    person: CostSharePersonSelection;
    amount: string;
    refunds: RefundRow[];
}

export interface ShareRowErrors {
    person?: string;
    amount?: string;
    refunds?: string;
}

export interface ShareValidation {
    rows: Record<string, ShareRowErrors>;
    total?: string;
    incomplete: boolean;
    valid: boolean;
}

export interface CostAmounts {
    totalCents: number | null;
    sharesCents: number;
    ownCents: number | null;
}

let sequence = 0;
const nextKey = () => `share-${++sequence}`;

export const EMPTY_PERSON: CostSharePersonSelection = { id: null, name: "" };

export const newShareRow = (): ShareRow => ({ key: nextKey(), person: EMPTY_PERSON, amount: "", refunds: [] });

export const newRefundRow = (row: ShareRow): RefundRow => {
    const pending = pendingCents(row);
    return { key: nextKey(), amount: pending > 0 ? fromCents(pending).toFixed(2) : "", date: todayIsoDate(), anticipated: false };
};

export const rowsFromShares = (shares: CostShare[] = []): ShareRow[] =>
    shares.map(share => ({
        key: nextKey(),
        person: { id: share.personId, name: share.personName },
        amount: String(share.amount),
        refunds: share.refunds.map(refund => ({
            key: nextKey(),
            amount: String(refund.amount),
            date: refund.refundDate ?? "",
            anticipated: refund.anticipated
        }))
    }));

export const parseAmountCents = (value: string): number | null => {
    const parsed = parseDecimal(value);
    if (parsed === null) return null;
    return Number.isNaN(parsed) ? NaN : toCents(parsed);
};

const validCents = (value: string): number | null => {
    const cents = parseAmountCents(value);
    return cents === null || Number.isNaN(cents) ? null : cents;
};

export const sumShareCents = (rows: { amount: string }[]): number =>
    rows.reduce((sum, row) => {
        const cents = validCents(row.amount);
        return cents !== null && cents > 0 ? sum + cents : sum;
    }, 0);

export const pendingCents = (row: ShareRow): number => (validCents(row.amount) ?? 0) - sumShareCents(row.refunds);

export const resolveCostAmounts = (amountInput: string, rows: ShareRow[], mode: AmountMode): CostAmounts => {
    const entered = validCents(amountInput);
    const sharesCents = sumShareCents(rows);
    const totalCents = entered === null ? null : mode === "OWN" ? entered + sharesCents : entered;
    return { totalCents, sharesCents, ownCents: totalCents === null ? null : totalCents - sharesCents };
};

export const convertAmountInput = (amountInput: string, rows: ShareRow[], to: AmountMode): string => {
    const entered = validCents(amountInput);
    if (entered === null) return amountInput;
    const sharesCents = sumShareCents(rows);
    const converted = to === "OWN" ? entered - sharesCents : entered + sharesCents;
    return converted >= 0 ? fromCents(converted).toFixed(2) : "";
};

export const validateShares = (rows: ShareRow[], totalCents: number | null): ShareValidation => {
    const errors: Record<string, ShareRowErrors> = {};
    const seen = new Set<string>();
    let incomplete = false;

    for (const row of rows) {
        const rowErrors: ShareRowErrors = {};
        const normalized = normalizeCostDescriptionName(row.person.name);

        if (!normalized) {
            incomplete = true;
        } else if (seen.has(normalized)) {
            rowErrors.person = "Essa pessoa já está na divisão.";
        } else {
            seen.add(normalized);
        }

        const cents = parseAmountCents(row.amount);
        if (cents === null) {
            incomplete = true;
        } else if (Number.isNaN(cents)) {
            rowErrors.amount = "Valor inválido.";
        } else if (cents <= 0) {
            rowErrors.amount = "O valor deve ser maior que zero.";
        }

        for (const refund of row.refunds) {
            const refundCents = parseAmountCents(refund.amount);
            if (refundCents === null) incomplete = true;
            else if (Number.isNaN(refundCents) || refundCents <= 0) rowErrors.refunds = "Informe um valor válido em cada devolução.";
        }
        if (!rowErrors.refunds && cents !== null && !Number.isNaN(cents) && pendingCents(row) < 0) {
            rowErrors.refunds = "As devoluções passam da parte da pessoa.";
        }

        if (rowErrors.person || rowErrors.amount || rowErrors.refunds) errors[row.key] = rowErrors;
    }

    const sharesCents = sumShareCents(rows);
    const total = totalCents !== null && sharesCents > totalCents
        ? `A soma das partes (${formatBRL(fromCents(sharesCents))}) passa do total pago (${formatBRL(fromCents(totalCents))}).`
        : undefined;

    return {
        rows: errors,
        total,
        incomplete,
        valid: !incomplete && !total && Object.keys(errors).length === 0
    };
};

export const toSharesPayload = (rows: ShareRow[]): CostShareInput[] =>
    rows.map(row => ({
        ...(row.person.id !== null
            ? { personId: row.person.id }
            : { personName: cleanCostDescriptionName(row.person.name) }),
        amount: fromCents(parseAmountCents(row.amount) ?? 0),
        refunds: row.refunds.map(refund => ({
            amount: fromCents(parseAmountCents(refund.amount) ?? 0),
            refundDate: refund.date || null,
            anticipated: refund.anticipated
        }))
    }));

const sumOf = (shares: CostShare[], field: "pendingAmount" | "anticipatedAmount") =>
    fromCents(shares.reduce((sum, share) => sum + toCents(share[field]), 0));

export const pendingOf = (shares: CostShare[] = []): number => sumOf(shares, "pendingAmount");

export const anticipatedOf = (shares: CostShare[] = []): number => sumOf(shares, "anticipatedAmount");

export const unpaidOf = (cost: Pick<Cost, "amount" | "paid" | "shares">): number =>
    cost.paid ? 0 : Math.max(fromCents(toCents(cost.amount ?? 0) - toCents(anticipatedOf(cost.shares))), 0);
