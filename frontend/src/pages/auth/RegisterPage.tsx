import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import toast from "react-hot-toast";
import axios from "axios";
import { Form, Input, Button } from "antd";

interface FormData {
    email: string;
    name: string;
    phone: string;
    password: string;
}

export function RegisterPage() {
    const { register: registerUser } = useAuth();
    const navigate = useNavigate();
    const [form] = Form.useForm<FormData>();

    const onSubmit = async (data: FormData) => {
        try {
            await registerUser(data);
            toast.success("Аккаунт создан!");
            navigate("/");
        } catch (err) {
            if (axios.isAxiosError(err)) {
                toast.error(err.response?.data?.message ?? "Ошибка регистрации");
            }
        }
    };

    return (
        <div style={styles.container}>
            <div style={styles.card}>
                <h1 style={styles.title}>Регистрация</h1>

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
                        label="Имя"
                        name="name"
                        rules={[
                            { required: true, message: "Имя обязательно" },
                            { min: 2, message: "Имя минимум 2 символа" },
                        ]}
                    >
                        <Input placeholder="Иван Иванов" size="large" />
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
                        <Input placeholder="+79001234567" size="large" />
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
                            Создать аккаунт
                        </Button>
                    </Form.Item>
                </Form>

                <p style={{ textAlign: "center", marginTop: 8 }}>
                    Уже есть аккаунт?{" "}
                    <Link to="/login" style={{ color: "#6366f1" }}>
                        Войти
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
};
