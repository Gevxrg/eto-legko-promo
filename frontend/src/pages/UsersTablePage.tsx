import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Table, Input, Tag, Button, Typography, Modal, Form } from "antd";
import type { ColumnsType, TablePaginationConfig } from "antd/es/table";
import type { SorterResult } from "antd/es/table/interface";
import { analyticsApi } from "../api/analytics";
import { DateRangeFilter } from "../components/DateRangeFilter";
import { useTableQuery } from "../hooks/useTableQuery";
import type { AnalyticsUser } from "../types";
import { useState } from "react";
import toast from "react-hot-toast";
import axios from "axios";
import { usersApi } from "../api/users";

export function UsersTablePage() {
    const { query, setPage, setPageSize, setSort, setDateRange, setSearch } = useTableQuery({ sortBy: "createdAt" });

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [form] = Form.useForm();
    const queryClient = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ["analytics-users", query],
        queryFn: () => analyticsApi.getUsers(query),
    });

    const createMutation = useMutation({
        mutationFn: usersApi.create,
        onSuccess: () => {
            toast.success("Пользователь создан!");
            queryClient.invalidateQueries({ queryKey: ["analytics-users"] });
            setIsModalOpen(false);
            form.resetFields();
        },
        onError: (err) => {
            if (axios.isAxiosError(err)) {
                toast.error(err.response?.data?.message ?? "Ошибка создания");
            }
        },
    });

    const deactivateMutation = useMutation({
        mutationFn: usersApi.deactivate,
        onSuccess: () => {
            toast.success("Пользователь деактивирован");
            queryClient.invalidateQueries({ queryKey: ["analytics-users"] });
        },
    });

    const columns: ColumnsType<AnalyticsUser> = [
        {
            title: "Пользователь",
            dataIndex: "name",
            sorter: true,
            render: (name, row) => (
                <div>
                    <div style={{ fontWeight: 500 }}>{name}</div>
                    <div style={{ fontSize: 12, color: "#94a3b8" }}>{row.email}</div>
                </div>
            ),
        },
        {
            title: "Телефон",
            dataIndex: "phone",
        },
        {
            title: "Статус",
            dataIndex: "isActive",
            render: (v) => <Tag color={v == 1 ? "green" : "red"}>{v ? "Активен" : "Неактивен"}</Tag>,
        },
        {
            title: "Заказов",
            dataIndex: "totalOrders",
            sorter: true,
            align: "right",
        },
        {
            title: "Сумма заказов",
            dataIndex: "totalSpent",
            sorter: true,
            align: "right",
            render: (v) => `${Number(v).toLocaleString()} ₽`,
        },
        {
            title: "Скидок получено",
            dataIndex: "totalDiscount",
            sorter: true,
            align: "right",
            render: (v) => `${Number(v).toLocaleString()} ₽`,
        },
        {
            title: "Промокодов",
            dataIndex: "promocodesUsed",
            sorter: true,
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

    const handleTableChange = (pagination: TablePaginationConfig, _: unknown, sorter: SorterResult<AnalyticsUser> | SorterResult<AnalyticsUser>[]) => {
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
                    Пользователи
                </Typography.Title>
                <Button type="primary" style={{ background: "#6366f1" }} onClick={() => setIsModalOpen(true)}>
                    Создать пользователя
                </Button>
            </div>

            <div style={styles.filters}>
                <Input.Search placeholder="Поиск по имени или email" allowClear style={{ width: 280 }} onSearch={setSearch} />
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

            <Modal title="Создать пользователя" open={isModalOpen} onCancel={() => setIsModalOpen(false)} onOk={() => form.submit()} confirmLoading={createMutation.isPending} okText="Создать" cancelText="Отмена" okButtonProps={{ style: { background: "#6366f1" } }}>
                <Form form={form} layout="vertical" onFinish={createMutation.mutate}>
                    <Form.Item
                        label="Email"
                        name="email"
                        rules={[
                            { required: true, message: "Email обязателен" },
                            { type: "email", message: "Некорректный email" },
                        ]}
                    >
                        <Input placeholder="you@example.com" />
                    </Form.Item>

                    <Form.Item
                        label="Имя"
                        name="name"
                        rules={[
                            { required: true, message: "Имя обязательно" },
                            { min: 2, message: "Имя минимум 2 символа" },
                        ]}
                    >
                        <Input placeholder="Иван Иванов" />
                    </Form.Item>

                    <Form.Item
                        label="Телефон"
                        name="phone"
                        rules={[
                            { required: true, message: "Телефон обязателен" },
                            {
                                pattern: /^\+?[0-9]{10,15}$/,
                                message: "Некорректный номер телефона",
                            },
                        ]}
                    >
                        <Input placeholder="+79001234567" />
                    </Form.Item>

                    <Form.Item
                        label="Пароль"
                        name="password"
                        rules={[
                            { required: true, message: "Пароль обязателен" },
                            { min: 6, message: "Пароль минимум 6 символов" },
                        ]}
                    >
                        <Input.Password placeholder="••••••" />
                    </Form.Item>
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
