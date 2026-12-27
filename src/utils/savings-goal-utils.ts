import { SavingsGoal } from "@/types/savings-goal";
import { formatBRL } from "@/utils/currency-utils";

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export const deadlineLabel = (deadline: string): string => {
    const [year, month] = deadline.split("-").map(Number);
    return `${MONTHS[month - 1]}/${year}`;
};

export const goalStatusText = (goal: SavingsGoal): string => {
    if (goal.achieved) return "Meta alcançada";
    if (goal.overdue && goal.deadline) return `Prazo vencido em ${deadlineLabel(goal.deadline)} · faltam ${formatBRL(goal.remainingAmount)}`;
    if (goal.monthlyNeeded !== null && goal.monthsLeft !== null) {
        const months = goal.monthsLeft === 1 ? "1 mês" : `${goal.monthsLeft} meses`;
        return `Guarde ${formatBRL(goal.monthlyNeeded)}/mês por ${months} para chegar lá`;
    }
    return `Faltam ${formatBRL(goal.remainingAmount)}`;
};

export const goalTone = (goal: SavingsGoal): "done" | "late" | "onTrack" =>
    goal.achieved ? "done" : goal.overdue ? "late" : "onTrack";
