import { create } from 'zustand'
import { login as loginRequest } from '../api/auth'
import type { LoginData, User } from '../types/auth'

// The session lives only in memory (not in localStorage), so reloading the page logs out
interface AuthState {
  token: string | null
  user: User | null
  login: (data: LoginData) => Promise<void>
  logout: () => void
}

export const useAuthStore = create<AuthState>()((set) => ({
  token: null,
  user: null,

  // if the API answers 401 the error goes up to the login page
  login: async (data) => {
    const response = await loginRequest(data)
    set({ token: response.token, user: response.user })
  },

  // clears the session, the components that use it update by themselves
  logout: () => set({ token: null, user: null }),
}))
