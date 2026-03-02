import type { TableQuery, TableResponse, AnalyticsUser, AnalyticsPromocode, AnalyticsUsage } from "../types";
import request from "./request";

function cleanParams(query: TableQuery) {
    return Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined && v !== ""));
}

export const analyticsApi = {
    getUsers: async (query: TableQuery) => {
        const res = await request.get<TableResponse<AnalyticsUser>>("/analytics/users", { params: cleanParams(query) });
        return res.data;
    },

    getPromocodes: async (query: TableQuery) => {
        const res = await request.get<TableResponse<AnalyticsPromocode>>("/analytics/promocodes", { params: cleanParams(query) });
        return res.data;
    },

    getUsages: async (query: TableQuery) => {
        const res = await request.get<TableResponse<AnalyticsUsage>>("/analytics/usages", { params: cleanParams(query) });
        return res.data;
    },
};
