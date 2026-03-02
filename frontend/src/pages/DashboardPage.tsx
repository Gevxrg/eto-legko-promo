import { Outlet, useNavigate, useLocation, Link } from "react-router-dom";
import { Layout, Menu, Button, Typography, Avatar } from "antd";
import { UserOutlined, TagOutlined, HistoryOutlined, ShoppingCartOutlined, LogoutOutlined } from "@ant-design/icons";
import { useAuth } from "../hooks/useAuth";
import toast from "react-hot-toast";

const { Header, Sider, Content } = Layout;

const menuItems = [
    { key: "/users", icon: <UserOutlined />, label: <Link to="/users">Пользователи</Link> },
    { key: "/promocodes", icon: <TagOutlined />, label: <Link to="/promocodes">Промокоды</Link> },
    { key: "/usages", icon: <HistoryOutlined />, label: <Link to="/usages">История</Link> },
    { key: "/orders", icon: <ShoppingCartOutlined />, label: <Link to="/orders">Заказы</Link> },
];

export function DashboardPage() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = async () => {
        await logout();
        toast.success("До свидания!");
        navigate("/login");
    };

    return (
        <Layout style={{ minHeight: "100vh" }}>
            <Sider theme="light" style={{ boxShadow: "2px 0 8px rgba(0,0,0,0.06)" }}>
                <div style={styles.logo}>
                    <Typography.Text strong style={{ fontSize: 16, color: "#6366f1" }}>
                        🎟 PromoManager
                    </Typography.Text>
                </div>
                <Menu mode="inline" selectedKeys={[location.pathname]} items={menuItems} style={{ borderRight: 0 }} />
            </Sider>

            <Layout>
                <Header style={styles.header}>
                    <Typography.Text style={{ color: "#475569" }}>
                        <Avatar icon={<UserOutlined />} style={{ marginRight: 8, background: "#6366f1" }} />
                        {user?.name}
                    </Typography.Text>
                    <Button icon={<LogoutOutlined />} onClick={handleLogout} danger type="text">
                        Выйти
                    </Button>
                </Header>

                <Content style={styles.content}>
                    <Outlet />
                </Content>
            </Layout>
        </Layout>
    );
}

const styles: Record<string, React.CSSProperties> = {
    logo: {
        height: 64,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        borderBottom: "1px solid #f0f0f0",
    },
    header: {
        background: "white",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 24px",
        boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
    },
    content: {
        margin: 24,
        padding: 24,
        background: "white",
        borderRadius: 12,
        minHeight: 360,
    },
};
