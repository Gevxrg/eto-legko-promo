import { useQuery } from "@tanstack/react-query";
import { Table, Input, Tag, Typography } from "antd";
import type { ColumnsType, TablePaginationConfig } from "antd/es/table";
import type { SorterResult } from "antd/es/table/interface";
import { analyticsApi } from "../api/analytics";
import { DateRangeFilter } from "../components/DateRangeFilter";
import { useTableQuery } from "../hooks/useTableQuery";
import type { AnalyticsUsage } from "../types";

export function UsagesTablePage() {
    const { query, setPage, setPageSize, setSort, setDateRange, setSearch } = useTableQuery({ sortBy: "usedAt" });

    const { data, isLoading } = useQuery({
        queryKey: ["analytics-usages", query],
        queryFn: () => analyticsApi.getUsages(query),
    });

    const columns: ColumnsType<AnalyticsUsage> = [
        {
            title: "Промокод",
            dataIndex: "promocodeCode",
            sorter: true,
            render: (v) => <Tag color="purple">{v}</Tag>,
        },
        {
            title: "Пользователь",
            dataIndex: "userName",
            sorter: true,
            render: (name, row) => (
                <div>
                    <div style={{ fontWeight: 500 }}>{name}</div>
                    <div style={{ fontSize: 12, color: "#94a3b8" }}>{row.userEmail}</div>
                </div>
            ),
        },
        {
            title: "Сумма скидки",
            dataIndex: "discountAmount",
            sorter: true,
            align: "right",
            render: (v) => `${Number(v).toLocaleString()} ₽`,
        },
        {
            title: "Дата",
            dataIndex: "usedAt",
            sorter: true,
            render: (v) => new Date(v).toLocaleString("ru-RU"),
        },
    ];

    const handleTableChange = (pagination: TablePaginationConfig, _: unknown, sorter: SorterResult<AnalyticsUsage> | SorterResult<AnalyticsUsage>[]) => {
        if (pagination.current) setPage(pagination.current);
        if (pagination.pageSize) setPageSize(pagination.pageSize);
        const s = Array.isArray(sorter) ? sorter[0] : sorter;
        if (s.field && s.order) {
            setSort(s.field as string, s.order === "ascend" ? "asc" : "desc");
        }
    };

    return (
        <div>
            <Typography.Title level={4} style={{ marginBottom: 16 }}>
                История использований
            </Typography.Title>

            <div style={styles.filters}>
                <Input.Search placeholder="Поиск по промокоду или email" allowClear style={{ width: 280 }} onSearch={setSearch} />
                <DateRangeFilter dateFrom={query.dateFrom} dateTo={query.dateTo} onChange={setDateRange} />
            </div>

            <Table
                rowKey="id"
                columns={columns}
                dataSource={data?.data}
                loading={isLoading}
                onChange={handleTableChange}
                pagination={{
                    current: query.page,
                    pageSize: query.pageSize,
                    total: data?.total,
                    showSizeChanger: true,
                    showTotal: (total) => `Всего: ${total}`,
                    pageSizeOptions: ["10", "20", "50"],
                }}
            />
        </div>
    );
}

const styles: Record<string, React.CSSProperties> = {
    filters: {
        display: "flex",
        gap: 12,
        marginBottom: 16,
        flexWrap: "wrap",
        alignItems: "center",
    },
};
