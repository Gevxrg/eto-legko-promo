import type { Promocode } from "../types";
import request from "./request";

export const promocodesApi = {
    create: async (data: { code: string; discountPercent: number; usageLimit?: number; perUserLimit?: number; dateFrom?: string; dateTo?: string }) => {
        const res = await request.post<Promocode>("/promocodes", data);
        return res.data;
    },

    update: async (id: string, data: Partial<Promocode>) => {
        const res = await request.patch<Promocode>(`/promocodes/${id}`, data);
        return res.data;
    },

    deactivate: async (id: string) => {
        const res = await request.delete<Promocode>(`/promocodes/${id}`);
        return res.data;
    },
};
