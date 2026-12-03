import axios from 'axios'
import { client } from './axios'
import { useAuthStore } from '../store/authStore'

// Before every request: adds the token when there is a session
client.interceptors.request.use((config) => {
  const { token } = useAuthStore.getState()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// After every response: a 401 with a token means it expired or is not valid, so we log out
client.interceptors.response.use(
  (response) => response,
  (error) => {
    const { token, logout } = useAuthStore.getState()
    if (axios.isAxiosError(error) && error.response?.status === 401 && token) {
      logout()
      window.location.assign('/login')
    }
    return Promise.reject(error)
  },
)
