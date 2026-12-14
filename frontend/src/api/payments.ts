import type { Payment } from '../types/subscription'
import { apiFetch } from './http'

// 200: the payments of the user, newest first. The interceptor adds the token
export async function getMyPayments() {
  const response = await apiFetch<{ data: Payment[] }>('/payments/me')
  return response.data
}
