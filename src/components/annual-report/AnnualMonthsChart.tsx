"use client";

import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import { AnnualReport } from "@/types/annual-report";
import { useChartTheme } from "@/hooks/use-chart-theme";
import { formatCompactCurrency, formatCurrency, formatMonthLong, formatMonthShort } from "@/utils/cost-analytics-utils";
import { cn } from "@/lib/utils";

const INCOME_COLOR = "#0284c7";
const EXPENSE_COLOR = { light: "#f97316", dark: "#ea580c" };

export function AnnualMonthsChart({ report }: { report: AnnualReport }) {
    const theme = useChartTheme();
    const expenseColor = theme.isDark ? EXPENSE_COLOR.dark : EXPENSE_COLOR.light;
    const rows = report.months.map(month => ({ ...month, label: formatMonthShort({ year: report.year, month: month.month }) }));
    const series = [
        { key: "income", name: "Renda", color: INCOME_COLOR },
        { key: "expense", name: "Gastos", color: expenseColor }
    ];

    return (
        <div className="space-y-4">
            <div className="flex gap-4 text-xs text-muted-foreground">
                {series.map(({ key, name, color }) => (
                    <span key={key} className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: color }} /> {name}
                    </span>
                ))}
            </div>
            <div className="h-[280px] w-full">
                <BarChart responsive style={{ width: "100%", height: "100%" }} data={rows} barGap={2} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke={theme.grid} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: theme.axis, fontSize: 12 }} minTickGap={8} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: theme.axis, fontSize: 12 }} tickFormatter={(value: number) => formatCompactCurrency(value)} width={72} />
                    <Tooltip
                        cursor={{ fill: theme.gridSubtle }}
                        contentStyle={theme.tooltipContent}
                        labelStyle={theme.tooltipLabel}
                        itemStyle={{ color: theme.label }}
                        labelFormatter={(_, payload) => {
                            const month = payload?.[0]?.payload?.month as number | undefined;
                            return month ? formatMonthLong({ year: report.year, month }) : "";
                        }}
                        formatter={(value) => formatCurrency(Number(value))}
                    />
                    {series.map(({ key, name, color }) => (
                        <Bar key={key} dataKey={key} name={name} fill={color} radius={[4, 4, 0, 0]} maxBarSize={20} />
                    ))}
                </BarChart>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full min-w-[28rem] text-sm">
                    <thead>
                        <tr className="border-b text-xs text-muted-foreground">
                            <th className="py-2 text-left font-medium">Mês</th>
                            <th className="py-2 text-right font-medium">Renda</th>
                            <th className="py-2 text-right font-medium">Gastos</th>
                            <th className="py-2 text-right font-medium">Sobra</th>
                        </tr>
                    </thead>
                    <tbody>
                        {report.months.map(month => (
                            <tr key={month.month} className="border-b border-border/50 last:border-0">
                                <td className="py-1.5">{formatMonthLong({ year: report.year, month: month.month })}</td>
                                <td className="py-1.5 text-right tabular-nums">{formatCurrency(month.income)}</td>
                                <td className="py-1.5 text-right tabular-nums">{formatCurrency(month.expense)}</td>
                                <td className={cn("py-1.5 text-right font-medium tabular-nums", month.balance < 0 && "text-red-600 dark:text-red-400")}>
                                    {formatCurrency(month.balance)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
