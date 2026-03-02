import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import toast from "react-hot-toast";
import axios from "axios";
import { Button, Form, Input } from "antd";

interface FormData {
    email: string;
    password: string;
}

export function LoginPage() {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const from = (location.state as { from?: { pathname: string } })?.from?.pathname ?? "/";
    const [form] = Form.useForm<FormData>();

    const onSubmit = async (data: FormData) => {
        try {
            await login(data.email, data.password);
            toast.success("Добро пожаловать!");
            navigate(from, { replace: true });
        } catch (err) {
            if (axios.isAxiosError(err)) {
                toast.error(err.response?.data?.message ?? "Ошибка входа");
            }
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.card}>
                <h1 style={styles.title}>Вход</h1>
                <Form form={form} layout="vertical" onFinish={onSubmit}>
                    <Form.Item
                        label="Email"
                        name="email"
                        rules={[
                            { required: true, message: "Email обязателен" },
                            { type: "email", message: "Некорректный email" },
                        ]}
                    >
                        <Input placeholder="you@example.com" size="large" />
                    </Form.Item>
                    <Form.Item
                        label="Пароль"
                        name="password"
                        rules={[
                            { required: true, message: "Пароль обязателен" },
                            { min: 6, message: "Пароль минимум 6 символов" },
                        ]}
                    >
                        <Input.Password placeholder="••••••" size="large" />
                    </Form.Item>

                    <Form.Item>
                        <Button type="primary" htmlType="submit" size="large" block style={{ background: "#6366f1", borderColor: "#6366f1" }}>
                            Войти
                        </Button>
                    </Form.Item>
                </Form>

                <p style={{ textAlign: "center", marginTop: 16 }}>
                    Нет аккаунта?{" "}
                    <Link to="/register" style={{ color: "#6366f1" }}>
                        Зарегистрироваться
                    </Link>
                </p>
            </div>
        </div>
    );
}

const styles: Record<string, React.CSSProperties> = {
    container: {
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f1f5f9",
    },
    card: {
        background: "white",
        borderRadius: 12,
        padding: "40px",
        width: "100%",
        maxWidth: 400,
        boxShadow: "0 4px 24px rgba(0,0,0,0.08)",
    },
    title: { textAlign: "center", marginBottom: 24, color: "#1e293b" },
    form: { display: "flex", flexDirection: "column", gap: 16 },
    field: { display: "flex", flexDirection: "column", gap: 4 },
    label: { fontSize: 14, fontWeight: 500, color: "#475569" },
    input: {
        padding: "10px 14px",
        borderRadius: 8,
        border: "1px solid #cbd5e1",
        fontSize: 14,
        outline: "none",
    },
    error: { color: "#ef4444", fontSize: 12 },
    button: {
        padding: "12px",
        background: "#6366f1",
        color: "white",
        border: "none",
        borderRadius: 8,
        fontSize: 15,
        fontWeight: 600,
        cursor: "pointer",
        marginTop: 8,
    },
};
