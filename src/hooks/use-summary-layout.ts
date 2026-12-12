import { useCallback, useEffect, useState } from "react";

const ORDER_KEY = "summary-cards-order";
const COLLAPSED_KEY = "summary-cards-collapsed";

const mergeOrder = (stored: string[], defaults: string[]) => [
    ...stored.filter(id => defaults.includes(id)),
    ...defaults.filter(id => !stored.includes(id)),
];

function readOrder(defaults: string[]): string[] {
    try {
        const raw = localStorage.getItem(ORDER_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : null;
        if (Array.isArray(parsed)) return mergeOrder(parsed.filter((id): id is string => typeof id === "string"), defaults);
    } catch {}
    return defaults;
}

function readCollapsed(): boolean {
    try {
        return localStorage.getItem(COLLAPSED_KEY) === "true";
    } catch {
        return false;
    }
}

export const moveItem = (order: string[], id: string, targetId: string): string[] => {
    const from = order.indexOf(id);
    const to = order.indexOf(targetId);
    if (from === -1 || to === -1 || from === to) return order;
    const next = [...order];
    next.splice(from, 1);
    next.splice(to, 0, id);
    return next;
};

export function useSummaryLayout(defaultOrder: string[]) {
    const [order, setOrder] = useState<string[]>(defaultOrder);
    const [collapsed, setCollapsedState] = useState(false);

    useEffect(() => {
        setOrder(readOrder(defaultOrder));
        setCollapsedState(readCollapsed());
    }, [defaultOrder]);

    const saveOrder = useCallback((next: string[]) => {
        setOrder(next);
        try {
            localStorage.setItem(ORDER_KEY, JSON.stringify(next));
        } catch {}
    }, []);

    const toggleCollapsed = useCallback(() => {
        setCollapsedState(prev => {
            const next = !prev;
            try {
                localStorage.setItem(COLLAPSED_KEY, String(next));
            } catch {}
            return next;
        });
    }, []);

    return { order, setOrder, saveOrder, collapsed, toggleCollapsed };
}
