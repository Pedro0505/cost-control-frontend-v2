import { useCallback, useRef } from "react";

export function useLatestRequest() {
    const counter = useRef(0);

    return useCallback(() => {
        const id = ++counter.current;
        return () => counter.current === id;
    }, []);
}
