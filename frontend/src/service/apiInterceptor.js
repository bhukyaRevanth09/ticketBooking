
import apiClient from "./apiClient";

let isRefreshing = false;
let failedQueue = [];

// Requests that must never trigger a token refresh
const AUTH_ENDPOINTS = [
    "/login",
    "/signup",
    "/refresh",
    "/logout",
    "/logout-all",
];

// Public API resource prefixes
const PUBLIC_PREFIXES = [
    "/movies",
    "/theatres",
    "/shows",
    "/seats",
    "/screens",
];

const processQueue = (error, token = null) => {
    failedQueue.forEach((promise) => {
        if (error) {
            promise.reject(error);
        } else {
            promise.resolve(token);
        }
    });

    failedQueue = [];
};

const clearAuthData = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");
};

const redirectToLogin = () => {
    if (window.location.pathname !== "/login") {
        window.location.href = "/login";
    }
};

// Check whether the request belongs to a public resource
const addPublicPrefix = (config) => {
    if (!config.url) return config;

    // Don't modify absolute URLs
    if (/^https?:\/\//i.test(config.url)) {
        return config;
    }

    const url = config.url;
    const path = url.split(/[?#]/)[0];

    // Don't add /public twice
    if (path === "/public" || path.startsWith("/public/")) {
        return config;
    }

    const isPublicRoute = PUBLIC_PREFIXES.some(
        (prefix) => path === prefix || path.startsWith(`${prefix}/`)
    );

    if (isPublicRoute) {
        config.url = `/public${url}`;
    }

    return config;
};

// REQUEST INTERCEPTOR
apiClient.interceptors.request.use(
    (config) => {

        // Automatically add /public to public API requests
        config = addPublicPrefix(config);

        // Attach access token
        const accessToken = localStorage.getItem("accessToken");

        if (accessToken) {
            config.headers = config.headers || {};
            config.headers.Authorization = `Bearer ${accessToken}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// RESPONSE INTERCEPTOR
apiClient.interceptors.response.use(
    (response) => response,

    async (error) => {
        const originalRequest = error.config;

        // Network error / no response from server
        if (!error.response || !originalRequest) {
            return Promise.reject(error);
        }

        const isAuthEndpoint = AUTH_ENDPOINTS.some((endpoint) =>
            originalRequest.url?.includes(endpoint)
        );

        if (
            error.response.status === 401 &&
            !originalRequest._retry &&
            !isAuthEndpoint
        ) {
            originalRequest._retry = true;

            // Wait if another request is already refreshing
            if (isRefreshing) {
                return new Promise((resolve, reject) => {
                    failedQueue.push({ resolve, reject });
                }).then((token) => {
                    originalRequest.headers.Authorization = `Bearer ${token}`;
                    return apiClient(originalRequest);
                });
            }

            isRefreshing = true;




            try {
                const response = await apiClient.post("/refresh");

                const newAccessToken = response.data.data.accessToken;

                localStorage.setItem("accessToken", newAccessToken);

                processQueue(null, newAccessToken);

                originalRequest.headers.Authorization =
                    `Bearer ${newAccessToken}`;

                return apiClient(originalRequest);

            } catch (refreshError) {
                processQueue(refreshError, null);

                clearAuthData();
                redirectToLogin();

                return Promise.reject(refreshError);

            } finally {
                isRefreshing = false;
            }
        }

        return Promise.reject(error);
    }
);

export default apiClient;
