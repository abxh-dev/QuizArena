import { create } from 'zustand';
import { persist } from 'zustand/middleware';

let unauthorizedHandler = null;

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      user: null,
      sessionMessage: null,

      setAuth: ({ token, user }) =>
        set({
          token,
          user,
          sessionMessage: null,
        }),

      logout: (reason = null) =>
        set({
          token: null,
          user: null,
          sessionMessage: reason,
        }),

      clearSessionMessage: () => set({ sessionMessage: null }),
    }),
    {
      name: 'quizarena-auth',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
      }),
    }
  )
);

export function handleUnauthorizedResponse() {
  const { token, logout } = useAuthStore.getState();
  if (token) {
    logout('Votre session a expiré. Veuillez vous reconnecter.');
  }
  if (unauthorizedHandler) {
    unauthorizedHandler();
  }
}
