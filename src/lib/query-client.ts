import { isServer, QueryClient } from "@tanstack/react-query";
import axios from "axios";
import { getApiErrorStatus, handleApiError } from "@/utils/error-handler";

function makeQueryClient() {
    return new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: 30_000,
                retry: false,
                refetchOnWindowFocus: false
            }
        }
    });
}

let browserQueryClient: QueryClient | undefined;

export function getQueryClient(): QueryClient {
    if (isServer) return makeQueryClient();
    if (!browserQueryClient) browserQueryClient = makeQueryClient();
    return browserQueryClient;
}

export function resetQueryCache() {
    getQueryClient().clear();
}

export async function fetchOr<T>(fallbackOnNotFound: T, request: () => Promise<T>): Promise<T> {
    try {
        return await request();
    } catch (error) {
        if (getApiErrorStatus(error) === 404) return fallbackOnNotFound;
        if (!axios.isCancel(error) && getApiErrorStatus(error) !== 401) handleApiError(error);
        throw error;
    }
}
