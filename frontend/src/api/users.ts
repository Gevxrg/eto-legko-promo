import request from "./request";


export const usersApi = {
    create: async (data: { email: string; name: string; phone: string; password: string }) => {
        const res = await request.post("/users", data);
        return res.data;
    },

    deactivate: async (id: string) => {
        const res = await request.delete(`/users/${id}`);
        return res.data;
    },

    update: async (id: string, data: { name?: string; phone?: string }) => {
        const res = await request.patch(`/users/${id}`, data);
        return res.data;
    },
};
