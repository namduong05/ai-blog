import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "../api/axios";

const authStore = create(
  persist(
    (set) => ({
      user: null,
      accessToken: null,

      loading: false,
      error: null,

      setAccessToken: (token) => set({ accessToken: token }),

      // Auth actions
      signUp: async (data) => {
        set({ loading: true, error: null });
        try {
          const response = await api.post("/auth/signup", data);
          set({ loading: false });
          return response.data;
        } catch (error) {
          set({
            loading: false,
            error: error.response?.data?.message || "Không thể đăng ký. Vui lòng thử lại.",
          });
          throw error;
        }
      },

      signIn: async (data) => {
        set({ loading: true, error: null });
        try {
          const response = await api.post("/auth/signin", data);

          set({
            user: response?.data?.data?.user,
            accessToken: response?.data?.data?.accessToken,
            loading: false,
          });

          return response.data;
        } catch (error) {
          set({
            loading: false,
            error: error.response?.data?.message || "Không thể đăng nhập. Vui lòng thử lại.",
          });
          throw error;
        }
      },

      clearSession: () => set({ user: null, accessToken: null }),

      signOut: async () => {
        await api.post("/auth/signout");
        set({ user: null, accessToken: null });
      },

      changeProfile: async (data) => {
        set({ loading: true, error: null });
        try {
          const response = await api.put("/auth/update-profile", data);
          set((state) => ({
            user: { ...state.user, ...response.data.data?.user },
            loading: false,
          }));
          return response.data;
        } catch (error) {
          set({
            loading: false,
            error: error.response?.data?.message || "Không thể cập nhật thông tin cá nhân.",
          });
          throw error;
        }
      },

      changePassword: async (data) => {
        set({ loading: true, error: null });
        try {
          const response = await api.put("/auth/change-password", data);
          set({ loading: false });
          return response.data;
        } catch (error) {
          set({
            loading: false,
            error: error.response?.data?.message || "Không thể đổi mật khẩu.",
          });
          throw error;
        }
      },

      sendCode: async (data) => {
        set({ loading: true, error: null });
        try {
          const response = await api.post(
            "/auth/send-verification-email",
            data,
          );
          set({ loading: false });
          return response.data;
        } catch (error) {
          set({
            loading: false,
            error: error.response?.data?.message || "Không thể gửi mã xác minh.",
          });
          throw error;
        }
      },

      verifyUser: async (data) => {
        set({ loading: true, error: null });
        try {
          const response = await api.post("/auth/verify-user", data);
          set((state) => ({
            user: { ...state.user, isVerified: true },
            loading: false,
          }));
          return response.data;
        } catch (error) {
          set({
            loading: false,
            error: error.response?.data?.message || "Không thể xác minh tài khoản.",
          });
          throw error;
        }
      },

      sendResetCode: async (data) => {
        set({ loading: true, error: null });
        try {
          const response = await api.post("/auth/forgot-password", data);
          set({ loading: false });
          return response.data;
        } catch (error) {
          set({
            loading: false,
            error: error.response?.data?.message || "Không thể gửi mã đặt lại mật khẩu.",
          });
          throw error;
        }
      },

      resetPassword: async (data) => {
        set({ loading: true, error: null });
        try {
          const response = await api.post("/auth/reset-password", data);
          set({ loading: false });
          return response.data;
        } catch (error) {
          set({
            loading: false,
            error: error.response?.data?.message || "Không thể đặt lại mật khẩu.",
          });
          throw error;
        }
      },
    }),
    {
      name: "auth-storage",

      partialize: (state) => ({
        user: state.user,
      }),
    },
  ),
);

export default authStore;
