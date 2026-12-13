import axios, { AxiosError } from "axios";
import Cookies from "js-cookie";
import { handleApiError, isDeletedContractConflict } from "@/utils/error-handler";
import "@/types/axios";

export const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL + "/api/v2"
});

const EXPIRED_SESSION_PATH = "/login?sessao=expirada";

const PUBLIC_AUTH_PATHS = ["/auth/login", "/auth/register"];

api.interceptors.request.use((config) => {
    const token = Cookies.get("auth_token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
        const isPublicAuthRequest = PUBLIC_AUTH_PATHS.some(path => error.config?.url?.startsWith(path));

        if (error.response?.status === 401 && !isPublicAuthRequest && typeof window !== "undefined") {
            Cookies.remove("auth_token");
            window.location.replace(`${window.location.origin}${EXPIRED_SESSION_PATH}`);
            return Promise.reject(error);
        }

        if (!error.config?.skipErrorToast && !isDeletedContractConflict(error)) {
            handleApiError(error);
        }

        return Promise.reject(error);
    }
);
