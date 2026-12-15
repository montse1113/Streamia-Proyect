import type { Plan } from './plan'

// What GET /subscriptions/me answers (never includes Stripe ids)
export interface Subscription {
  id: number
  status: 'active' | 'past_due' | 'canceled' | 'expired'
  currentPeriodEnd: string | null // the user keeps access until this date
  plan: Plan
}

// One item of GET /payments/me
export interface Payment {
  id: number
  amount: number
  currency: string
  status: 'succeeded' | 'failed' | 'refunded'
  paidAt: string | null
  planName: string | null
}
