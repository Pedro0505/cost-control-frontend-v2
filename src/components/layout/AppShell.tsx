"use client";

import { ReactNode, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Header } from "@/components/header/Header";
import { DesktopSidebar, MobileSidebar } from "./AppSidebar";

const HIDDEN_ROUTES = ["/login", "/register"];
const STORAGE_KEY = "sidebar-expanded";
const DESKTOP_QUERY = "(min-width: 1024px)";

function readStoredExpanded() {
    try {
        const value = localStorage.getItem(STORAGE_KEY);
        if (value !== null) return value === "true";
    } catch {}
    return window.matchMedia("(min-width: 1280px)").matches;
}

export function AppShell({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const [expanded, setExpanded] = useState(true);
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        setExpanded(readStoredExpanded());
    }, []);

    useEffect(() => {
        setMobileOpen(false);
    }, [pathname]);

    useEffect(() => {
        const media = window.matchMedia(DESKTOP_QUERY);
        const close = () => media.matches && setMobileOpen(false);
        media.addEventListener("change", close);
        return () => media.removeEventListener("change", close);
    }, []);

    const toggleMenu = () => {
        if (window.matchMedia(DESKTOP_QUERY).matches) {
            setExpanded(prev => {
                const next = !prev;
                try {
                    localStorage.setItem(STORAGE_KEY, String(next));
                } catch {}
                return next;
            });
        } else {
            setMobileOpen(true);
        }
    };

    if (HIDDEN_ROUTES.includes(pathname)) {
        return <main className="flex-1 w-full bg-page-alt">{children}</main>;
    }

    return (
        <>
            <Header onMenuClick={toggleMenu} />
            <div className="flex flex-1 bg-page-alt">
                <DesktopSidebar expanded={expanded} />
                <MobileSidebar open={mobileOpen} onOpenChange={setMobileOpen} />
                <main className="min-w-0 flex-1">{children}</main>
            </div>
        </>
    );
}
