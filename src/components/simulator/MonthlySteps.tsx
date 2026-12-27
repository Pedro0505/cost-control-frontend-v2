import { ArrowRight } from "lucide-react";
import { MonthlyStep } from "@/utils/clt-pj-comparison";
import { formatBRL } from "@/utils/currency-utils";
import { cn } from "@/lib/utils";

export function MonthlySteps({ title, steps, note }: { title: string; steps: MonthlyStep[]; note?: string }) {
    const first = steps[0]?.amount ?? 0;
    const taxes = steps.filter(step => step.deduction).reduce((sum, step) => sum + step.amount, 0);
    const rate = first > 0 ? (taxes / first) * 100 : 0;

    return (
        <div className="rounded-lg border bg-muted/40 px-3 py-2.5">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="font-medium">{title}</span>
                <span>{rate.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% de impostos</span>
            </div>
            <ol className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                {steps.map((step, index) => (
                    <li key={step.label} className="flex items-center gap-2">
                        {index > 0 && <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />}
                        <span className="flex flex-col leading-tight">
                            <span className="text-[11px] text-muted-foreground">{step.label}</span>
                            <span className={cn(
                                "tabular-nums font-medium",
                                step.deduction && "text-red-600 dark:text-red-400",
                                index === steps.length - 1 && "text-emerald-700 dark:text-emerald-300"
                            )}>
                                {step.deduction ? "−" : ""}{formatBRL(step.amount)}
                            </span>
                        </span>
                    </li>
                ))}
            </ol>
            {note && <p className="mt-1.5 text-[11px] text-muted-foreground">{note}</p>}
        </div>
    );
}
