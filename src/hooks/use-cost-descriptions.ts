"use client";

import { useEffect, useSyncExternalStore } from "react";
import Cookies from "js-cookie";
import { costDescriptionService } from "@/services/cost-description";
import { CostDescription } from "@/types/cost-description";
import { cleanCostDescriptionName, sortCostDescriptions, upsertCostDescription } from "@/utils/cost-description-utils";

interface CostDescriptionState {
    items: CostDescription[];
    loading: boolean;
    loaded: boolean;
}

let state: CostDescriptionState = { items: [], loading: false, loaded: false };
let loadedForToken: string | undefined;
let pending: Promise<void> | null = null;
const subscribers = new Set<() => void>();

const setState = (patch: Partial<CostDescriptionState>) => {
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

export function refreshCostDescriptions(): Promise<void> {
    const token = Cookies.get("auth_token");
    setState({ loading: true });
    const request = costDescriptionService.list()
        .then(items => {
            loadedForToken = token;
            setState({ items: sortCostDescriptions(items), loaded: true });
        })
        .catch(() => undefined)
        .finally(() => {
            if (pending === request) pending = null;
            setState({ loading: false });
        });
    pending = request;
    return request;
}

function ensureCostDescriptionsLoaded(): Promise<void> {
    if (pending) return pending;
    if (state.loaded && loadedForToken === Cookies.get("auth_token")) return Promise.resolve();
    if (loadedForToken !== Cookies.get("auth_token")) setState({ items: [], loaded: false });
    return refreshCostDescriptions();
}

export async function createCostDescription(name: string): Promise<CostDescription> {
    const created = await costDescriptionService.create({ name: cleanCostDescriptionName(name) });
    setState({ items: upsertCostDescription(state.items, created) });
    return created;
}

export async function renameCostDescription(id: number, name: string): Promise<CostDescription> {
    const updated = await costDescriptionService.rename(id, { name: cleanCostDescriptionName(name) });
    setState({ items: upsertCostDescription(state.items, updated) });
    return updated;
}

export async function removeCostDescription(id: number): Promise<void> {
    await costDescriptionService.remove(id);
    setState({ items: state.items.filter(item => item.id !== id) });
}

export function useCostDescriptions() {
    const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

    useEffect(() => {
        ensureCostDescriptionsLoaded();
    }, []);

    return {
        ...snapshot,
        refresh: refreshCostDescriptions,
        create: createCostDescription,
        rename: renameCostDescription,
        remove: removeCostDescription
    };
}
