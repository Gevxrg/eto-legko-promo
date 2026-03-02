import { useState } from "react";
import type { TableQuery } from "../types";
import dayjs from "dayjs";

export const datePresets = {
    today: () => ({
        dateFrom: dayjs().startOf("day").format("YYYY-MM-DD HH:mm:ss"),
        dateTo: dayjs().endOf("day").format("YYYY-MM-DD HH:mm:ss"),
    }),
    last7: () => ({
        dateFrom: dayjs().subtract(7, "day").startOf("day").format("YYYY-MM-DD HH:mm:ss"),
        dateTo: dayjs().endOf("day").format("YYYY-MM-DD HH:mm:ss"),
    }),
    last30: () => ({
        dateFrom: dayjs().subtract(30, "day").startOf("day").format("YYYY-MM-DD HH:mm:ss"),
        dateTo: dayjs().endOf("day").format("YYYY-MM-DD HH:mm:ss"),
    }),
};

export function useTableQuery(defaults?: Partial<TableQuery>) {
    const [query, setQuery] = useState<TableQuery>({
        page: 1,
        pageSize: 10,
        sortOrder: "desc",
        ...defaults,
    });

    const setPage = (page: number) => setQuery((q) => ({ ...q, page }));

    const setPageSize = (pageSize: number) => setQuery((q) => ({ ...q, page: 1, pageSize }));

    const setSort = (sortBy: string, sortOrder: "asc" | "desc") => setQuery((q) => ({ ...q, sortBy, sortOrder }));

    const setDateRange = (dateFrom?: string, dateTo?: string) => setQuery((q) => ({ ...q, page: 1, dateFrom, dateTo }));

    const setSearch = (search: string) => setQuery((q) => ({ ...q, page: 1, search }));

    return { query, setPage, setPageSize, setSort, setDateRange, setSearch };
}
