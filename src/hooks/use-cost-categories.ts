"use client";

import { useEffect, useSyncExternalStore } from "react";
import { currentSession } from "@/lib/session";
import { costCategoryService } from "@/services/cost-category";
import { CostCategory } from "@/types/cost-category";
import { cleanCostDescriptionName } from "@/utils/cost-description-utils";
import { sortCostCategories } from "@/utils/cost-category-utils";

interface CostCategoryState {
    items: CostCategory[];
    loading: boolean;
    loaded: boolean;
}

let state: CostCategoryState = { items: [], loading: false, loaded: false };
let loadedForSession: number | undefined;
let pending: Promise<void> | null = null;
const subscribers = new Set<() => void>();

const setState = (patch: Partial<CostCategoryState>) => {
    state = { ...state, ...patch };
    subscribers.forEach(notify => notify());
};

const subscribe = (notify: () => void) => {
    subscribers.add(notify);
    return () => {
        subscribers.delete(notify);
    };
};

const getSnapshot = () => state;

export function refreshCostCategories(): Promise<void> {
    const session = currentSession();
    setState({ loading: true });
    const request = costCategoryService.list()
        .then(items => {
            loadedForSession = session;
            setState({ items: sortCostCategories(items), loaded: true });
        })
        .catch(() => undefined)
        .finally(() => {
            if (pending === request) pending = null;
            setState({ loading: false });
        });
    pending = request;
    return request;
}

function ensureCostCategoriesLoaded(): Promise<void> {
    if (pending) return pending;
    if (state.loaded && loadedForSession === currentSession()) return Promise.resolve();
    if (loadedForSession !== currentSession()) setState({ items: [], loaded: false });
    return refreshCostCategories();
}

const upsert = (item: CostCategory) =>
    setState({ items: sortCostCategories([...state.items.filter(existing => existing.id !== item.id), item]) });

export async function createCostCategory(name: string): Promise<CostCategory> {
    const created = await costCategoryService.create({ name: cleanCostDescriptionName(name) });
    upsert(created);
    return created;
}

export async function renameCostCategory(id: number, name: string): Promise<CostCategory> {
    const updated = await costCategoryService.rename(id, { name: cleanCostDescriptionName(name) });
    upsert(updated);
    return updated;
}

export async function removeCostCategory(id: number): Promise<void> {
    await costCategoryService.remove(id);
    setState({ items: state.items.filter(item => item.id !== id) });
}

export function useCostCategories() {
    const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

    useEffect(() => {
        ensureCostCategoriesLoaded();
    }, []);

    return {
        ...snapshot,
        refresh: refreshCostCategories,
        create: createCostCategory,
        rename: renameCostCategory,
        remove: removeCostCategory
    };
}
