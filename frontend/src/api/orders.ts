import type { Order } from "../types";
import request from "./request";

export const ordersApi = {
    create: async (data: { amount: number }) => {
        const res = await request.post<Order>("/orders", data);
        return res.data;
    },

    getMyOrders: async () => {
        const res = await request.get<Order[]>("/orders/my");
        return res.data;
    },

    applyPromocode: async (orderId: string, code: string) => {
        const res = await request.post(`/orders/${orderId}/apply-promocode`, {
            code,
        });
        return res.data;
    },
};
