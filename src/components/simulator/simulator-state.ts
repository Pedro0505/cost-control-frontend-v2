import { CltGainKind, Comparison, CostMode, Frequency } from "@/utils/clt-pj-comparison";
import { parseDecimal } from "@/utils/form-utils";

export interface GainRow {
    id: string;
    label: string;
    amount: string;
    frequency: Frequency;
    kind: CltGainKind;
}

export interface ExtraRow {
    id: string;
    label: string;
    amount: string;
    frequency: Frequency;
}

export interface CostRow {
    id: string;
    label: string;
    pj: string;
    clt: string;
    frequency: Frequency;
    mode: CostMode;
}

export interface OverrideValue {
    manual: boolean;
    value: string;
}

export interface SimulatorForm {
    clt: {
        grossSalary: string;
        includeFgts: boolean;
        sellVacation: boolean;
        gains: GainRow[];
    };
    pj: {
        monthlyRevenue: string;
        monthsBilled: string;
        dasRate: OverrideValue;
        proLabore: OverrideValue;
        inssMonthly: OverrideValue;
        irrfMonthly: OverrideValue;
        extras: ExtraRow[];
    };
    dependents: string;
    costs: CostRow[];
}

export const STORAGE_KEY = "clt-pj-simulator:v2";

export const newId = () =>
    typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

const auto = (): OverrideValue => ({ manual: false, value: "" });

export const defaultForm = (): SimulatorForm => ({
    clt: {
        grossSalary: "10000",
        includeFgts: true,
        sellVacation: false,
        gains: [
            { id: newId(), label: "Vale-refeição / alimentação", amount: "1000", frequency: "monthly", kind: "benefit" },
            { id: newId(), label: "PLR", amount: "0", frequency: "annual", kind: "plr" }
        ]
    },
    pj: {
        monthlyRevenue: "15000",
        monthsBilled: "12",
        dasRate: auto(),
        proLabore: auto(),
        inssMonthly: auto(),
        irrfMonthly: auto(),
        extras: []
    },
    dependents: "0",
    costs: [
        { id: newId(), label: "Contador", pj: "300", clt: "0", frequency: "monthly", mode: "fixed" },
        { id: newId(), label: "Plano de saúde", pj: "800", clt: "0", frequency: "monthly", mode: "fixed" }
    ]
});

const num = (value: string) => {
    const parsed = parseDecimal(value);
    return parsed !== null && Number.isFinite(parsed) ? parsed : 0;
};
const int = (value: string, min: number, max: number) => Math.min(Math.max(Math.trunc(num(value)), min), max);
const override = ({ manual, value }: OverrideValue, scale = 1) => (manual && value.trim() ? num(value) * scale : null);

export function toComparison(form: SimulatorForm): Comparison {
    const dependents = int(form.dependents, 0, 20);
    return {
        clt: {
            grossSalary: num(form.clt.grossSalary),
            dependents,
            includeFgts: form.clt.includeFgts,
            sellVacation: form.clt.sellVacation,
            gains: form.clt.gains.map(gain => ({ ...gain, amount: num(gain.amount) }))
        },
        pj: {
            monthlyRevenue: num(form.pj.monthlyRevenue),
            monthsBilled: int(form.pj.monthsBilled, 1, 12),
            dependents,
            dasRate: override(form.pj.dasRate, 0.01),
            proLabore: override(form.pj.proLabore),
            inssMonthly: override(form.pj.inssMonthly),
            irrfMonthly: override(form.pj.irrfMonthly),
            extras: form.pj.extras.map(extra => ({ ...extra, amount: num(extra.amount) }))
        },
        costs: form.costs.map(cost => ({ ...cost, mode: cost.mode ?? "fixed", pj: num(cost.pj), clt: num(cost.clt) }))
    };
}

export function loadForm(): SimulatorForm | null {
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw) as SimulatorForm;
        if (!parsed?.clt || !parsed?.pj || !Array.isArray(parsed.costs)) return null;
        return { ...parsed, costs: parsed.costs.map(cost => ({ ...cost, mode: cost.mode ?? "fixed" })) };
    } catch {
        return null;
    }
}

export function saveForm(form: SimulatorForm) {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
    } catch {
        return;
    }
}
