import type { User } from "../types";
import request from "./request";

interface AuthResponse {
    user: User;
}

export const authApi = {
    register: async (data: { email: string; name: string; phone: string; password: string }) => {
        const res = await request.post<AuthResponse>("/auth/register", data);
        return res.data;
    },

    login: async (data: { email: string; password: string }) => {
        const res = await request.post<AuthResponse>("/auth/login", data);
        return res.data;
    },

    logout: async () => {
        await request.post("/auth/logout");
    },

    me: async () => {
        const res = await request.get<User>("/auth/me");
        return res.data;
    },
};
