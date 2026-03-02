import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { authApi } from "../api/auth";
import type { User } from "../types";

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (data: { email: string; name: string; phone: string; password: string }) => Promise<void>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        authApi
            .me()
            .then((data) => setUser(data as unknown as User))
            .catch(() => setUser(null))
            .finally(() => setIsLoading(false));
    }, []);

    const login = async (email: string, password: string) => {
        const { user } = await authApi.login({ email, password });
        setUser(user);
    };

    const register = async (data: { email: string; name: string; phone: string; password: string }) => {
        const { user } = await authApi.register(data);
        setUser(user);
    };

    const logout = async () => {
        await authApi.logout();
        setUser(null);
    };


    return <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used within AuthProvider");
    return ctx;
}
