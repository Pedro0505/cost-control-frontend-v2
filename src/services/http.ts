import axios, { AxiosError } from "axios";
import { handleApiError, isDeletedContractConflict } from "@/utils/error-handler";
import "@/types/axios";

export const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL + "/api/v2",
    withCredentials: true
});

const EXPIRED_SESSION_PATH = "/login?sessao=expirada";

const PUBLIC_AUTH_PATHS = ["/auth/login", "/auth/register", "/auth/logout"];

api.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
        const isPublicAuthRequest = PUBLIC_AUTH_PATHS.some(path => error.config?.url?.startsWith(path));

        if (error.response?.status === 401 && !isPublicAuthRequest && typeof window !== "undefined") {
            return api.post("/auth/logout", null, { skipErrorToast: true })
                .catch(() => undefined)
                .then(() => {
                    window.location.replace(`${window.location.origin}${EXPIRED_SESSION_PATH}`);
                    return Promise.reject(error);
                });
        }

        if (!error.config?.skipErrorToast && !isDeletedContractConflict(error)) {
            handleApiError(error);
        }

        return Promise.reject(error);
    }
);
