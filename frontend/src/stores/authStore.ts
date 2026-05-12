import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthUser } from '@/types/auth';

interface AuthState {
  user: AuthUser | null;
  permissions: Set<string>;
  isAuthenticated: boolean;

  login: (user: AuthUser, accessToken: string, refreshToken: string) => void;
  logout: () => void;
  setUser: (user: AuthUser) => void;
  /** Cập nhật permissions từ server (gọi khi dashboard load để tránh stale cache) */
  refreshPermissions: (permissions: string[]) => void;
}

/**
 * authStore — luu trang thai xac thuc va permissions
 * Persist vao localStorage (tru permissions Set se duoc rebuild)
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      permissions: new Set<string>(),
      isAuthenticated: false,

      login: (user, accessToken, refreshToken) => {
        localStorage.setItem('access_token', accessToken);
        localStorage.setItem('refresh_token', refreshToken);
        set({
          user,
          permissions: new Set(user.permissions),
          isAuthenticated: true,
        });
      },

      logout: () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        set({ user: null, permissions: new Set(), isAuthenticated: false });
      },

      setUser: (user) => {
        set({ user, permissions: new Set(user.permissions), isAuthenticated: true });
      },

      refreshPermissions: (permissions) => {
        set((state) => ({
          permissions: new Set(permissions),
          // Cập nhật luôn user.permissions để rehydration sau này dùng đúng
          user: state.user ? { ...state.user, permissions } : null,
        }));
      },
    }),
    {
      name: 'itsm-auth',
      // Chi persist user, khong persist Set (Se-serialize) — token luu rieng o localStorage
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
      onRehydrateStorage: () => (state) => {
        // Rebuild permissions Set sau khi hydrate
        if (state?.user?.permissions) {
          state.permissions = new Set(state.user.permissions);
        }
      },
    },
  ),
);
