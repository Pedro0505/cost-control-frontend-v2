"use client";

import { useQuery } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/query-client";

type CatalogOptions<T> = {
    queryKey: readonly unknown[];
    list: () => Promise<T[]>;
    sort: (items: T[]) => T[];
};

export function createCatalog<T extends { id: number }>({ queryKey, list, sort }: CatalogOptions<T>) {
    const queryFn = async () => sort(await list());

    const setItems = (update: (items: T[]) => T[]) =>
        getQueryClient().setQueryData<T[]>(queryKey, (items = []) => sort(update(items)));

    const refresh = async () => {
        await getQueryClient().invalidateQueries({ queryKey });
    };

    const upsert = (item: T) => setItems(items => [...items.filter(existing => existing.id !== item.id), item]);

    const removeItem = (id: number) => setItems(items => items.filter(item => item.id !== id));

    const useCatalog = () => {
        const query = useQuery({ queryKey, queryFn });
        return {
            items: query.data ?? [],
            loading: query.isFetching,
            loaded: query.isSuccess
        };
    };

    return { refresh, upsert, removeItem, useCatalog };
}
