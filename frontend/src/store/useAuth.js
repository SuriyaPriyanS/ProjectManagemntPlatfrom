import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axios from 'axios';

const API_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:3000/api/v1';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,

      login: async (email, password) => {
        const response = await axios.post(
          `${API_URL}/auth/login`,
          { email, password }
        );

        const {
          accessToken,
          refreshToken,
          user,
        } = response.data.data;

        set({
          user,
          accessToken,
          refreshToken,
        });

        return user;
      },

      register: async (payload) => {
        // Create User
        await axios.post(
          `${API_URL}/auth/register`,
          payload
        );

        // Auto Login
        const loginResponse = await axios.post(
          `${API_URL}/auth/login`,
          {
            email: payload.email,
            password: payload.password,
          }
        );

        const {
          accessToken,
          refreshToken,
          user,
        } = loginResponse.data.data;

        set({
          user,
          accessToken,
          refreshToken,
        });

        return user;
      },

      logout: async () => {
        try {
          const token = get().accessToken;

          if (token) {
            await axios.post(
              `${API_URL}/auth/logout`,
              {},
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              }
            );
          }
        } finally {
          set({
            user: null,
            accessToken: null,
            refreshToken: null,
          });
        }
      },

      setAccessToken: (accessToken) =>
        set({ accessToken }),

      isAuthenticated: () =>
        !!get().accessToken,

      hasPermission: (permission) => {
        const user = get().user;

        if (!user) return false;

        if (
          user.roles &&
          user.roles.includes('admin')
        ) {
          return true;
        }

        return (
          user.permissions &&
          user.permissions.includes(permission)
        );
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
    }
  )
);
