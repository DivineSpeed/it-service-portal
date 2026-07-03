import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useAuthStore = create(
  persist(
    (set) => ({
      user:            null,
      isAuthenticated: false,

      // Token is in an httpOnly cookie — we never see it here.
      // We only store display data (name, role, email) for the UI.
      login: (user) => set({ user, isAuthenticated: true }),

      logout: () => set({ user: null, isAuthenticated: false }),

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
