import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Table, Input, Tag, Button, Typography, Space, Form, Modal, InputNumber } from "antd";
import type { ColumnsType, TablePaginationConfig } from "antd/es/table";
import type { SorterResult } from "antd/es/table/interface";
import { analyticsApi } from "../api/analytics";
import { promocodesApi } from "../api/promocodes";
import { DateRangeFilter } from "../components/DateRangeFilter";
import { useTableQuery } from "../hooks/useTableQuery";
import type { AnalyticsPromocode } from "../types";
import { useState } from "react";
import toast from "react-hot-toast";

export function PromocodesTablePage() {
    const { query, setPage, setPageSize, setSort, setDateRange, setSearch } = useTableQuery({ sortBy: "createdAt" });

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [form] = Form.useForm();
    const queryClient = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ["analytics-promocodes", query],
        queryFn: () => analyticsApi.getPromocodes(query),
    });

    const createMutation = useMutation({
        mutationFn: promocodesApi.create,
        onSuccess: () => {
            toast.success("Промокод создан!");
            queryClient.invalidateQueries({ queryKey: ["analytics-promocodes"] });
            setIsModalOpen(false);
            form.resetFields();
        },
        onError: () => toast.error("Ошибка создания промокода"),
    });

    const deactivateMutation = useMutation({
        mutationFn: promocodesApi.deactivate,
        onSuccess: () => {
            toast.success("Промокод деактивирован");
            queryClient.invalidateQueries({ queryKey: ["analytics-promocodes"] });
        },
    });


    console.log(data)
    const columns: ColumnsType<AnalyticsPromocode> = [
        {
            title: "Код",
            dataIndex: "code",
            sorter: true,
            render: (v) => <Tag color="purple">{v}</Tag>,
        },
        {
            title: "Скидка",
            dataIndex: "discountPercent",
            sorter: true,
            align: "right",
            render: (v) => `${v}%`,
        },
        {
            title: "Статус",
            dataIndex: "isActive",
            render: (v) => <Tag color={v ? "green" : "red"}>{v ? "Активен" : "Неактивен"}</Tag>,
        },
        {
            title: "Использований",
            dataIndex: "totalUsages",
            sorter: true,
            align: "right",
        },
        {
            title: "Выручка",
            dataIndex: "totalRevenue",
            sorter: true,
            align: "right",
            render: (v) => `${Number(v).toLocaleString()} ₽`,
        },
        {
            title: "Скидок выдано",
            dataIndex: "totalDiscount",
            sorter: true,
            align: "right",
            render: (v) => `${Number(v).toLocaleString()} ₽`,
        },
        {
            title: "Уник. польз.",
            dataIndex: "uniqueUsers",
            sorter: true,
            align: "right",
        },
        {
            title: "Лимит",
            dataIndex: "usageLimit",
            render: (v) => v ?? "∞",
            align: "right",
        },
        {
            title: "Действия",
            render: (_, row) =>
                row.isActive ? (
                    <Button danger size="small" onClick={() => deactivateMutation.mutate(row.id)}>
                        Деактивировать
                    </Button>
                ) : null,
        },
    ];

    const handleTableChange = (pagination: TablePaginationConfig, _: unknown, sorter: SorterResult<AnalyticsPromocode> | SorterResult<AnalyticsPromocode>[]) => {
        if (pagination.current) setPage(pagination.current);
        if (pagination.pageSize) setPageSize(pagination.pageSize);
        const s = Array.isArray(sorter) ? sorter[0] : sorter;
        if (s.field && s.order) {
            setSort(s.field as string, s.order === "ascend" ? "asc" : "desc");
        }
    };

    return (
        <div>
            <div style={styles.header}>
                <Typography.Title level={4} style={{ margin: 0 }}>
                    Промокоды
                </Typography.Title>
                <Button type="primary" style={{ background: "#6366f1" }} onClick={() => setIsModalOpen(true)}>
                    Создать промокод
                </Button>
            </div>

            <div style={styles.filters}>
                <Input.Search placeholder="Поиск по коду" allowClear style={{ width: 280 }} onSearch={setSearch} />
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

            <Modal title="Создать промокод" open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()} confirmLoading={createMutation.isPending} okText="Создать" cancelText="Отмена" okButtonProps={{ style: { background: "#6366f1" } }}>
                <Form form={form} layout="vertical" onFinish={createMutation.mutate}>
                    <Form.Item label="Код промокода" name="code" rules={[{ required: true, message: "Введите код" }]}>
                        <Input placeholder="SUMMER2024" style={{ textTransform: "uppercase" }} />
                    </Form.Item>

                    <Form.Item label="Процент скидки" name="discountPercent" rules={[{ required: true, message: "Введите процент" }]}>
                        <InputNumber min={1} max={100} style={{ width: "100%" }} addonAfter="%" />
                    </Form.Item>

                    <Space style={{ width: "100%" }}>
                        <Form.Item label="Общий лимит" name="usageLimit" style={{ flex: 1 }}>
                            <InputNumber min={1} style={{ width: "100%" }} placeholder="∞" />
                        </Form.Item>
                        <Form.Item label="Лимит на юзера" name="perUserLimit" style={{ flex: 1 }}>
                            <InputNumber min={1} style={{ width: "100%" }} placeholder="∞" />
                        </Form.Item>
                    </Space>

                    <Space style={{ width: "100%" }}>
                        <Form.Item label="Дата начала" name="dateFrom" style={{ flex: 1 }}>
                            <Input type="date" />
                        </Form.Item>
                        <Form.Item label="Дата окончания" name="dateTo" style={{ flex: 1 }}>
                            <Input type="date" />
                        </Form.Item>
                    </Space>
                </Form>
            </Modal>
        </div>
    );
}

const styles: Record<string, React.CSSProperties> = {
    header: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 16,
    },
    filters: {
        display: "flex",
        gap: 12,
        marginBottom: 16,
        flexWrap: "wrap",
        alignItems: "center",
    },
};
