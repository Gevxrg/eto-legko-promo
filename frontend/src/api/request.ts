import axios from "axios";

const request = axios.create({
    baseURL: "http://localhost:8000",
});

request.interceptors.request.use(
    (config) => {
        config.withCredentials = true;
        return config;
    },
    (error) => Promise.reject(error),
);

request.interceptors.response.use(
    (response) => response,
    (error) => {
        const isAuthRoute = ['/login', '/register'].includes(window.location.pathname);
        if (error.response?.status === 401 && !isAuthRoute) {
            window.location.href = '/login';
        }
        return Promise.reject(error);
    },
);

export default request;
