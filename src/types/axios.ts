import "axios";

export interface ApiError {
    message: string;
    statusCode?: number;
}

declare module "axios" {
    interface AxiosRequestConfig {
        skipErrorToast?: boolean;
    }
}
