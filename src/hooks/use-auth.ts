"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { startNewSession } from "@/lib/session";
import { AuthCredentials, RegisterCredentials } from "@/types/auth";
import { loginUser, logoutUser, registerUser } from "@/services/auth-service";

export function useAuth() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const login = async (credentials: AuthCredentials) => {
        setLoading(true);
        try {
            await loginUser(credentials);
            startNewSession();
            router.push("/");
        } finally {
            setLoading(false);
        }
    };

    const register = async (credentials: RegisterCredentials) => {
        setLoading(true);
        try {
            await registerUser(credentials);
            return true;
        } finally {
            setLoading(false);
        }
    };

    const logout = async () => {
        await logoutUser().catch(() => undefined);
        startNewSession();
        router.push("/login");
    };

    return {
        login,
        register,
        logout,
        loading
    };
}
