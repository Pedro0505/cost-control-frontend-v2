import { describe, expect, it } from "vitest";
import { SavingsGoal } from "@/types/savings-goal";
import { deadlineLabel, goalStatusText, goalTone } from "@/utils/savings-goal-utils";

const goal = (overrides: Partial<SavingsGoal> = {}): SavingsGoal => ({
    id: 1,
    name: "Reserva",
    targetAmount: 1000,
    savedAmount: 400,
    remainingAmount: 600,
    progressPercentage: 40,
    deadline: "2027-06-30",
    monthsLeft: 7,
    monthlyNeeded: 85.72,
    achieved: false,
    overdue: false,
    ...overrides
});

const normalize = (text: string) => text.replace(/\s/g, " ");

describe("savings goal utils", () => {
    it("mostra quanto guardar por mês até o prazo", () => {
        expect(normalize(goalStatusText(goal()))).toBe("Guarde R$ 85,72/mês por 7 meses para chegar lá");
        expect(normalize(goalStatusText(goal({ monthsLeft: 1, monthlyNeeded: 600 })))).toBe("Guarde R$ 600,00/mês por 1 mês para chegar lá");
    });

    it("avisa quando a meta foi alcançada ou o prazo passou", () => {
        expect(goalStatusText(goal({ achieved: true }))).toBe("Meta alcançada");
        expect(normalize(goalStatusText(goal({ overdue: true, monthlyNeeded: null })))).toBe("Prazo vencido em jun/2027 · faltam R$ 600,00");
        expect(goalTone(goal({ overdue: true }))).toBe("late");
        expect(goalTone(goal({ achieved: true }))).toBe("done");
    });

    it("mostra só o que falta quando não há prazo", () => {
        expect(normalize(goalStatusText(goal({ deadline: null, monthsLeft: null, monthlyNeeded: null })))).toBe("Faltam R$ 600,00");
    });

    it("formata o prazo como mês/ano", () => {
        expect(deadlineLabel("2027-01-31")).toBe("jan/2027");
    });
});
