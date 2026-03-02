export interface User {
    id: string;
    email: string;
    name: string;
    phone: string;
    isActive: boolean;
    createdAt: string;
}

export interface Promocode {
    id: string;
    code: string;
    discountPercent: number;
    usageLimit: number | null;
    perUserLimit: number | null;
    dateFrom: string | null;
    dateTo: string | null;
    isActive: boolean;
    createdAt: string;
}

export interface Order {
    _id: string;
    userId: string;
    amount: number;
    discountAmount: number;
    promocodeId: string | null;
    createdAt: string;
}

export interface AnalyticsUser {
    id: string;
    email: string;
    name: string;
    phone: string;
    isActive: boolean;
    createdAt: string;
    totalOrders: number;
    totalSpent: number;
    totalDiscount: number;
    promocodesUsed: number;
}

export interface AnalyticsPromocode {
    id: string;
    code: string;
    discountPercent: number;
    usageLimit: number | null;
    perUserLimit: number | null;
    isActive: boolean;
    createdAt: string;
    totalUsages: number;
    totalRevenue: number;
    totalDiscount: number;
    uniqueUsers: number;
}

export interface AnalyticsUsage {
    id: string;
    promocodeCode: string;
    userEmail: string;
    userName: string;
    orderId: string;
    discountAmount: number;
    usedAt: string;
}

export interface TableResponse<T> {
    data: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}

export interface TableQuery {
    page: number;
    pageSize: number;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    dateFrom?: string;
    dateTo?: string;
    search?: string;
}
