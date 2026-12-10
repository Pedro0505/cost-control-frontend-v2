"use client";

import { ReactNode } from "react";
import { AlertCircle, FileText, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shadcn/ui/card";
import { Button } from "@/shadcn/ui/button";
import { cn } from "@/lib/utils";

interface CardProps {
    title: string;
    icon: ReactNode;
    actions?: ReactNode;
    subtitle?: ReactNode;
    children: ReactNode;
    className?: string;
    busy?: boolean;
}

export function AnalyticsCard({ title, icon, actions, subtitle, children, className, busy }: CardProps) {
    return (
        <Card className={cn("bg-card shadow-sm border-slate-100 dark:border-border rounded-2xl overflow-hidden", className)}>
            <CardHeader className="border-b border-slate-50 dark:border-border pb-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1 min-w-0">
                        <CardTitle className="flex items-center gap-2 text-lg font-bold text-slate-800 dark:text-slate-100">
                            {icon}
                            {title}
                        </CardTitle>
                        {subtitle && <div className="text-sm text-muted-foreground">{subtitle}</div>}
                    </div>
                    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
                </div>
            </CardHeader>
            <CardContent className={cn("pt-6 transition-opacity", busy && "opacity-60")} aria-busy={busy || undefined}>
                {children}
            </CardContent>
        </Card>
    );
}

export function Skeleton({ className }: { className?: string }) {
    return <div className={cn("animate-pulse rounded-lg bg-slate-100 dark:bg-muted/60", className)} />;
}

interface MessageProps {
    message: string;
    tone?: "empty" | "error";
    onRetry?: () => void;
    className?: string;
}

export function BlockMessage({ message, tone = "empty", onRetry, className }: MessageProps) {
    const Icon = tone === "error" ? AlertCircle : FileText;
    return (
        <div
            role={tone === "error" ? "alert" : undefined}
            className={cn(
                "flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-200 dark:border-border bg-card/50 px-4 py-12 text-center",
                className
            )}
        >
            <Icon className={cn("h-10 w-10", tone === "error" ? "text-red-400" : "text-slate-300 dark:text-slate-600")} />
            <p className={cn("text-sm font-medium", tone === "error" ? "text-red-600 dark:text-red-400" : "text-slate-400")}>
                {message}
            </p>
            {onRetry && (
                <Button variant="outline" size="sm" onClick={onRetry} className="gap-2">
                    <RefreshCw className="h-3.5 w-3.5" /> Tentar novamente
                </Button>
            )}
        </div>
    );
}

export function SplitBar({ left, right, leftClassName, rightClassName, label }: {
    left: number;
    right: number;
    leftClassName: string;
    rightClassName: string;
    label?: string;
}) {
    const total = left + right;
    const leftWidth = total > 0 ? (left / total) * 100 : 0;
    return (
        <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-muted" role="img" aria-label={label}>
            {total > 0 && (
                <>
                    <div className={leftClassName} style={{ width: `${leftWidth}%` }} />
                    <div className={rightClassName} style={{ width: `${100 - leftWidth}%` }} />
                </>
            )}
        </div>
    );
}
