import { useEffect, useRef } from "react";

export type DataKey = "contracts" | "incomes" | "costs" | "financial-balance" | "periods";

type Listener = (keys: DataKey[]) => void;

const listeners = new Set<Listener>();

export function invalidateData(...keys: DataKey[]) {
    listeners.forEach(listener => listener(keys));
}

export function useDataInvalidation(key: DataKey, callback: () => void) {
    const callbackRef = useRef(callback);

    useEffect(() => {
        callbackRef.current = callback;
    }, [callback]);

    useEffect(() => {
        const listener: Listener = (keys) => {
            if (keys.includes(key)) callbackRef.current();
        };
        listeners.add(listener);
        return () => {
            listeners.delete(listener);
        };
    }, [key]);
}
