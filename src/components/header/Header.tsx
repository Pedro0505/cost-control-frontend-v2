"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { User, LogOut, UserCircle, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { getMe } from "@/services/auth-service";
import { UserProfile } from "@/types/auth";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/shadcn/ui/dropdown-menu";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Brand } from "@/components/layout/AppSidebar";

interface Props {
    onMenuClick: () => void;
}

export function Header({ onMenuClick }: Props) {
    const { logout } = useAuth();
    const [user, setUser] = useState<UserProfile | null>(null);
    const [loadingUser, setLoadingUser] = useState(false);

    useEffect(() => {
        async function fetchUserProfile() {
            setLoadingUser(true);
            try {
                const profile = await getMe();
                setUser(profile);
            } catch {
                setUser(null);
            } finally {
                setLoadingUser(false);
            }
        }

        fetchUserProfile();
    }, []);

    const initial = user?.username?.trim().charAt(0) || null;

    return (
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-4 border-b border-chrome-border bg-chrome/95 px-2 backdrop-blur supports-[backdrop-filter]:bg-chrome/85 sm:px-4">
            <Brand onMenuClick={onMenuClick} menuLabel="Alternar menu de navegação" />

            <div className="flex shrink-0 items-center gap-2 pr-2">
                <ThemeToggle />

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button
                            type="button"
                            className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-sm font-semibold uppercase text-white shadow-sm ring-offset-background transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        >
                            {initial ?? <User className="h-5 w-5" />}
                            <span className="sr-only">Menu de usuário</span>
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56 bg-white rounded-xl shadow-lg border-slate-100 p-1 dark:bg-popover dark:border-border">
                        <div className="px-3 py-2.5">
                            {loadingUser ? (
                                <div className="flex items-center justify-center py-1">
                                    <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                                </div>
                            ) : (
                                <>
                                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
                                        {user?.username || "Usuário"}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                        {user?.email || ""}
                                    </p>
                                </>
                            )}
                        </div>

                        <DropdownMenuSeparator className="my-1 bg-slate-100 dark:bg-border" />

                        <DropdownMenuItem asChild>
                            <Link
                                href="/profile"
                                className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-accent transition-colors cursor-pointer"
                            >
                                <UserCircle className="h-4 w-4" />
                                Meu Perfil
                            </Link>
                        </DropdownMenuItem>

                        <DropdownMenuSeparator className="my-1 bg-slate-100 dark:bg-border" />

                        <DropdownMenuItem
                            onClick={logout}
                            className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 dark:text-red-400 rounded-lg cursor-pointer transition-colors hover:!bg-red-600 hover:!text-white focus:!bg-red-600 focus:!text-white"
                        >
                            <LogOut className="h-4 w-4" />
                            Sair
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </header>
    );
}
