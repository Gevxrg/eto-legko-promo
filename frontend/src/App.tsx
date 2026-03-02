import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./hooks/useAuth";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LoginPage } from "./pages/auth/LoginPage";
import { RegisterPage } from "./pages/auth/RegisterPage";
import { DashboardPage } from "./pages/DashboardPage";
import { UsersTablePage } from "./pages/UsersTablePage";
import { PromocodesTablePage } from "./pages/PromocodesTablePage";
import { UsagesTablePage } from "./pages/UsagesTablePage";
import { OrdersPage } from "./pages/OrdersPage";

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            retry: 1,
            staleTime: 30_000,
        },
    },
});

export default function App() {
    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <BrowserRouter>
                    <Routes>
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/register" element={<RegisterPage />} />
                        <Route
                            path="/*"
                            element={
                                <ProtectedRoute>
                                    <DashboardPage />
                                </ProtectedRoute>
                            }
                        >
                            <Route path="users" element={<UsersTablePage />} />
                            <Route path="promocodes" element={<PromocodesTablePage />} />
                            <Route path="usages" element={<UsagesTablePage />} />
                            <Route path="orders" element={<OrdersPage />} />
                        </Route>
                    </Routes>
                </BrowserRouter>
                <Toaster position="top-right" />
            </AuthProvider>
        </QueryClientProvider>
    );
}
