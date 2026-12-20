import { api } from "@/services/http";
import { AuthCredentials, ChangePasswordInput, RegisterCredentials, UserProfile } from "@/types/auth";

export async function loginUser(credentials: AuthCredentials): Promise<void> {
    await api.post("/auth/login", credentials, { skipErrorToast: true });
}

export async function logoutUser(): Promise<void> {
    await api.post("/auth/logout", null, { skipErrorToast: true });
}

export async function registerUser(credentials: RegisterCredentials): Promise<void> {
    await api.post("/auth/register", credentials, { skipErrorToast: true });
}

export async function changePassword(input: ChangePasswordInput): Promise<void> {
    await api.put("/auth/password", input, { skipErrorToast: true });
}

export async function getMe(): Promise<UserProfile> {
    const { data } = await api.get<UserProfile>("/auth/me");
    return data;
}