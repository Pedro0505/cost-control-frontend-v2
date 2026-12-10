"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/shadcn/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/shadcn/ui/sheet";
import { isActiveRoute, NAV_SECTIONS, RAIL_ITEMS } from "./nav-items";

export function Brand({ onMenuClick, menuLabel }: { onMenuClick: () => void; menuLabel: string }) {
    return (
        <div className="flex min-w-0 items-center gap-2">
            <Button
                variant="ghost"
                size="icon"
                onClick={onMenuClick}
                className="h-10 w-10 shrink-0 rounded-full text-foreground hover:bg-chrome-hover"
            >
                <Menu className="h-5 w-5" />
                <span className="sr-only">{menuLabel}</span>
            </Button>
            <Link href="/" className="flex min-w-0 items-center gap-2 rounded-md px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-sm">
                    <Wallet className="h-4 w-4" />
                </span>
                <span className="truncate text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                    Controle de Finanças
                </span>
            </Link>
        </div>
    );
}

function ExpandedNav({ onNavigate }: { onNavigate?: () => void }) {
    const pathname = usePathname();

    return (
        <nav aria-label="Navegação principal" className="flex flex-col px-3 py-3">
            {NAV_SECTIONS.map((section, index) => (
                <div
                    key={section.title ?? index}
                    className={cn("flex flex-col gap-0.5 py-3", index > 0 && "border-t border-chrome-border")}
                >
                    {section.title && (
                        <p className="px-3 pb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{section.title}</p>
                    )}
                    {section.items.map(({ href, label, icon: Icon }) => {
                        const active = isActiveRoute(pathname, href);
                        return (
                            <Link
                                key={href}
                                href={href}
                                onClick={onNavigate}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                    "flex h-10 items-center gap-5 rounded-lg px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                    active
                                        ? "bg-chrome-active font-semibold text-blue-700 dark:text-blue-100"
                                        : "text-slate-700 hover:bg-chrome-hover hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50"
                                )}
                            >
                                <Icon className={cn("h-5 w-5 shrink-0", active ? "text-blue-600 dark:text-blue-400" : "text-slate-500 dark:text-slate-400")} />
                                <span className="truncate">{label}</span>
                            </Link>
                        );
                    })}
                </div>
            ))}
            <p className="border-t border-chrome-border px-3 pt-4 text-xs text-slate-500">
                © {new Date().getFullYear()} Controle de Finanças
            </p>
        </nav>
    );
}

function RailNav() {
    const pathname = usePathname();

    return (
        <nav aria-label="Navegação principal" className="flex flex-col items-center gap-1 px-1 py-2">
            {RAIL_ITEMS.map(({ href, label, shortLabel, icon: Icon }) => {
                const active = isActiveRoute(pathname, href);
                return (
                    <Link
                        key={href}
                        href={href}
                        title={label}
                        aria-label={label}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                            "flex w-16 flex-col items-center gap-1.5 rounded-lg py-4 text-[10px] leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            active
                                ? "bg-chrome-active font-semibold text-blue-700 dark:text-blue-100"
                                : "text-slate-600 hover:bg-chrome-hover hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-50"
                        )}
                    >
                        <Icon className={cn("h-5 w-5", active && "text-blue-600 dark:text-blue-400")} />
                        <span>{shortLabel}</span>
                    </Link>
                );
            })}
        </nav>
    );
}

export function DesktopSidebar({ expanded }: { expanded: boolean }) {
    return (
        <aside
            className={cn(
                "sticky top-16 hidden h-[calc(100vh-4rem)] shrink-0 overflow-y-auto overflow-x-hidden border-r border-chrome-border bg-chrome lg:block",
                expanded ? "w-[264px]" : "w-[72px]"
            )}
        >
            {expanded ? <ExpandedNav /> : <RailNav />}
        </aside>
    );
}

export function MobileSidebar({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent side="left" className="w-72 max-w-[85vw] overflow-y-auto border-r border-chrome-border bg-chrome p-0 sm:max-w-72 [&>button]:hidden">
                <SheetTitle className="sr-only">Controle de Finanças</SheetTitle>
                <SheetDescription className="sr-only">Navegação principal</SheetDescription>
                <div className="flex h-16 items-center border-b border-chrome-border px-4">
                    <Brand onMenuClick={() => onOpenChange(false)} menuLabel="Fechar menu de navegação" />
                </div>
                <ExpandedNav onNavigate={() => onOpenChange(false)} />
            </SheetContent>
        </Sheet>
    );
}
