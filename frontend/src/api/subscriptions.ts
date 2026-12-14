import type { Subscription } from '../types/subscription'
import { apiFetch } from './http'

// 200: { data: { url } } with the Stripe page. The interceptor adds the token
export async function createCheckout(planId: number) {
  const response = await apiFetch<{ data: { url: string } }>('/subscriptions/checkout', 'POST', { planId })
  return response.data.url
}

// 200: the latest subscription, or null if the user never subscribed
export async function getMySubscription() {
  const response = await apiFetch<{ data: Subscription | null }>('/subscriptions/me')
  return response.data
}

// 200: the canceled subscription. 404 when there is no active subscription
export async function cancelSubscription() {
  const response = await apiFetch<{ data: Subscription }>('/subscriptions/me', 'DELETE')
  return response.data
}
