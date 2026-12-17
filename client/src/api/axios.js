import axios from "axios";
import authStore from "../store/authStore";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL?.trim() || "/api/v1",
  timeout: 20000,
  withCredentials: true,
});

let pendingRefresh;

api.interceptors.request.use((config) => {
  const token = authStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && originalRequest &&
        !originalRequest._retry && !originalRequest.signal?.aborted &&
        !originalRequest.url?.startsWith("/auth/refresh") &&
        !originalRequest.url?.startsWith("/auth/signout")) {
      originalRequest._retry = true;

      try {
        pendingRefresh ??= api.post("/auth/refresh")
          .then(({ data }) => {
            authStore.getState().setAccessToken(data.accessToken);
            return data.accessToken;
          })
          .catch((refreshError) => {
            if ([401, 403].includes(refreshError.response?.status)) authStore.getState().clearSession();
            throw refreshError;
          })
          .finally(() => { pendingRefresh = undefined; });
        const accessToken = await pendingRefresh;

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export default api;
