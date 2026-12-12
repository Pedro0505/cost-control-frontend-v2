import { Card, CardContent, CardHeader, CardTitle } from "@/shadcn/ui/card";
import React from "react";

type SummaryCardProps = {
    title: string;
    value: string;
    color: SummaryCardColor;
    icon: React.ReactNode;
    hint?: React.ReactNode;
};

export type SummaryCardColor = "green" | "red" | "orange" | "blue" | "amber" | "violet" | "slate";

const colorMap = {
    green: "text-green-600 dark:text-green-400",
    red: "text-red-600 dark:text-red-400",
    orange: "text-orange-600 dark:text-orange-400",
    blue: "text-blue-600 dark:text-blue-400",
    amber: "text-amber-600 dark:text-amber-400",
    violet: "text-violet-600 dark:text-violet-400",
    slate: "text-slate-600 dark:text-slate-300",
};

const footerLineMap = {
    green: "bg-green-600 dark:bg-green-500",
    red: "bg-red-600 dark:bg-red-500",
    orange: "bg-orange-500 dark:bg-orange-500",
    blue: "bg-blue-600 dark:bg-blue-500",
    amber: "bg-amber-500 dark:bg-amber-500",
    violet: "bg-violet-600 dark:bg-violet-500",
    slate: "bg-slate-500 dark:bg-slate-400",
};


type SummaryCardLayoutProps = {
    dragging?: boolean;
    dragHandle?: React.ReactNode;
} & Omit<React.HTMLAttributes<HTMLDivElement>, "title" | "color">;

export function SummaryCard({ title, value, color, icon, hint, dragging, dragHandle, className, ...rest }: SummaryCardProps & SummaryCardLayoutProps) {
    const state = dragging ? "opacity-40 ring-2 ring-primary/40" : "";

    return (
        <Card className={`group relative overflow-hidden transition-shadow ${state} ${className ?? ""}`} {...rest}>
            <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-2">
                <span className={colorMap[color]}>{icon}</span>
                <CardTitle className="flex-1 text-sm font-medium text-muted-foreground">
                    {title}
                </CardTitle>
                {dragHandle}
            </CardHeader>

            <CardContent>
                <div className={`text-2xl font-bold ${colorMap[color]}`}>
                    {value}
                </div>
                {hint && <div className="mt-1 pb-3 text-xs text-muted-foreground">{hint}</div>}
            </CardContent>
            <div
                className={`absolute left-4 right-4 bottom-3 h-1 rounded-full ${footerLineMap[color]}`}
            />
        </Card>
    );
}
