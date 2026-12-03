import { apiFetch } from './http'

// 200: { data: { url } } with the Stripe page. The interceptor adds the token
export async function createCheckout(planId: number) {
  const response = await apiFetch<{ data: { url: string } }>('/subscriptions/checkout', 'POST', { planId })
  return response.data.url
}
