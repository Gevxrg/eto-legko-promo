import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Table, Button, Typography, Modal, Form, InputNumber, Input, Tag } from "antd";
import type { ColumnsType } from "antd/es/table";
import { ordersApi } from "../api/orders";
import type { Order } from "../types";
import { useState } from "react";
import toast from "react-hot-toast";
import axios from "axios";

export function OrdersPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isPromoOpen, setIsPromoOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [createForm] = Form.useForm();
  const [promoForm] = Form.useForm();
  const queryClient = useQueryClient();

  const { data: orders, isLoading } = useQuery({
    queryKey: ["my-orders"],
    queryFn: ordersApi.getMyOrders,
  });

  const createMutation = useMutation({
    mutationFn: ordersApi.create,
    onSuccess: () => {
      toast.success("Заказ создан!");
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
      setIsCreateOpen(false);
      createForm.resetFields();
    },
    onError: () => toast.error("Ошибка создания заказа"),
  });

  const applyMutation = useMutation({
    mutationFn: ({ orderId, code }: { orderId: string; code: string }) =>
      ordersApi.applyPromocode(orderId, code),
    onSuccess: (data) => {
      toast.success(
        `Промокод применён! Скидка: ${data.discountAmount} ₽. Итого: ${data.finalAmount} ₽`,
      );
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
      setIsPromoOpen(false);
      promoForm.resetFields();
    },
    onError: (err) => {
      if (axios.isAxiosError(err)) {
        toast.error(err.response?.data?.message ?? "Ошибка применения промокода");
      }
    },
  });

  const handleApplyPromo = (values: { code: string }) => {
    if (!selectedOrderId) return;
    applyMutation.mutate({ orderId: selectedOrderId, code: values.code });
  };

  const columns: ColumnsType<Order> = [
    {
      title: "ID заказа",
      dataIndex: "id",
      render: (v) => (
        <Typography.Text code style={{ fontSize: 11 }}>
          {v?.slice(-8)}
        </Typography.Text>
      ),
    },
    {
      title: "Сумма",
      dataIndex: "amount",
      render: (v) => `${Number(v).toLocaleString()} ₽`,
    },
    {
      title: "Скидка",
      dataIndex: "discountAmount",
      render: (v) =>
        v > 0 ? (
          <Tag color="green">-{Number(v).toLocaleString()} ₽</Tag>
        ) : (
          "—"
        ),
    },
    {
      title: "Итого",
      render: (_, row) => `${(row.amount - row.discountAmount).toLocaleString()} ₽`,
    },
    {
      title: "Промокод",
      dataIndex: "promocodeId",
      render: (v) =>
        v ? <Tag color="purple">Применён</Tag> : <Tag>Нет</Tag>,
    },
    {
      title: "Дата",
      dataIndex: "createdAt",
      render: (v) => new Date(v).toLocaleString("ru-RU"),
    },
    {
      title: "Действия",
      render: (_, row) =>
        !row.promocodeId ? (
          <Button
            size="small"
            type="primary"
            ghost
            onClick={() => {
              setSelectedOrderId(row._id);
              setIsPromoOpen(true);
            }}
          >
            Применить промокод
          </Button>
        ) : null,
    },
  ];

  return (
    <div>
      <div style={styles.header}>
        <Typography.Title level={4} style={{ margin: 0 }}>
          Мои заказы
        </Typography.Title>
        <Button
          type="primary"
          style={{ background: "#6366f1" }}
          onClick={() => setIsCreateOpen(true)}
        >
          Создать заказ
        </Button>
      </div>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={orders}
        loading={isLoading}
        pagination={{ pageSize: 10, showTotal: (t) => `Всего: ${t}` }}
      />

      {/* Модалка создания заказа */}
      <Modal
        title="Создать заказ"
        open={isCreateOpen}
        onCancel={() => setIsCreateOpen(false)}
        onOk={() => createForm.submit()}
        confirmLoading={createMutation.isPending}
        okText="Создать"
        cancelText="Отмена"
        okButtonProps={{ style: { background: "#6366f1" } }}
      >
        <Form form={createForm} layout="vertical" onFinish={createMutation.mutate}>
          <Form.Item
            label="Сумма заказа"
            name="amount"
            rules={[
              { required: true, message: "Введите сумму" },
              { type: "number", min: 1, message: "Сумма должна быть больше 0" },
            ]}
          >
            <InputNumber
              min={1}
              style={{ width: "100%" }}
              placeholder="1000"
              addonAfter="₽"
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* Модалка применения промокода */}
      <Modal
        title="Применить промокод"
        open={isPromoOpen}
        onCancel={() => setIsPromoOpen(false)}
        onOk={() => promoForm.submit()}
        confirmLoading={applyMutation.isPending}
        okText="Применить"
        cancelText="Отмена"
        okButtonProps={{ style: { background: "#6366f1" } }}
      >
        <Form form={promoForm} layout="vertical" onFinish={handleApplyPromo}>
          <Form.Item
            label="Код промокода"
            name="code"
            rules={[{ required: true, message: "Введите код промокода" }]}
          >
            <Input
              placeholder="SUMMER2024"
              style={{ textTransform: "uppercase" }}
            />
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
};