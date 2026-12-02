import axios from 'axios'

// One client for the whole app
// In Railway VITE_API_URL has the backend url, in local we use the Vite proxy
export const client = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  timeout: 10000,
  headers: {
    Accept: 'application/json',
  },
})