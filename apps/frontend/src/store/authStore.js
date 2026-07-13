import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import queryClient from '../lib/queryClient';

const useAuthStore = create(
  persist(
    (set) => ({
      user:            null,
      isAuthenticated: false,

      // Token is in an httpOnly cookie — we never see it here.
      // We only store display data (name, role, email) for the UI.
      login: (user) => set({ user, isAuthenticated: true }),

      // Clears the query cache too — otherwise the next person to log in in
      // this same tab could briefly see the previous user's cached data
      // (e.g. "My Requests") until each query happened to refetch on its
      // own. Centralized here rather than at each of the 5 call sites
      // (topbar, session-expiry guard, 401 interceptor, chat page) so none
      // of them can forget it.
      logout: () => {
        queryClient.clear();
        set({ user: null, isAuthenticated: false });
      },

      updateUser: (updatedUser) =>
        set((state) => ({ user: { ...state.user, ...updatedUser } })),
    }),
    {
      name: 'auth-storage',
      // Only persist user profile — never a token.
      // localStorage will contain: { user: { id, fullName, role, email, ... } }
      partialize: (state) => ({ user: state.user }),
      onRehydrateStorage: () => (state) => {
        // If user data survived the page refresh, restore authenticated state.
        // The first protected API call will validate the session cookie server-side.
        if (state?.user) {
          state.isAuthenticated = true;
        }
      },
    }
  )
);

export default useAuthStore;
