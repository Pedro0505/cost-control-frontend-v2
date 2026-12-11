"use client";

import { useEffect, useSyncExternalStore } from "react";
import Cookies from "js-cookie";
import { costSharePersonService } from "@/services/cost-share-person";
import { CostSharePerson } from "@/types/cost-share";
import { cleanCostDescriptionName, sortCostDescriptions, upsertCostDescription } from "@/utils/cost-description-utils";

interface CostSharePeopleState {
    items: CostSharePerson[];
    loading: boolean;
    loaded: boolean;
}

let state: CostSharePeopleState = { items: [], loading: false, loaded: false };
let loadedForToken: string | undefined;
let pending: Promise<void> | null = null;
const subscribers = new Set<() => void>();

const setState = (patch: Partial<CostSharePeopleState>) => {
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

export function refreshCostSharePeople(): Promise<void> {
    const token = Cookies.get("auth_token");
    setState({ loading: true });
    const request = costSharePersonService.list()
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

function ensureCostSharePeopleLoaded(): Promise<void> {
    if (pending) return pending;
    if (state.loaded && loadedForToken === Cookies.get("auth_token")) return Promise.resolve();
    if (loadedForToken !== Cookies.get("auth_token")) setState({ items: [], loaded: false });
    return refreshCostSharePeople();
}

export async function renameCostSharePerson(id: number, name: string): Promise<CostSharePerson> {
    const updated = await costSharePersonService.rename(id, { name: cleanCostDescriptionName(name) });
    setState({ items: upsertCostDescription(state.items, updated) });
    return updated;
}

export async function removeCostSharePerson(id: number): Promise<void> {
    await costSharePersonService.remove(id);
    setState({ items: state.items.filter(item => item.id !== id) });
}

export function useCostSharePeople() {
    const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

    useEffect(() => {
        ensureCostSharePeopleLoaded();
    }, []);

    return {
        ...snapshot,
        refresh: refreshCostSharePeople,
        rename: renameCostSharePerson,
        remove: removeCostSharePerson
    };
}
