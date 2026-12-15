import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiFetch } from './http'
import { getMyPayments } from './payments'
import { cancelSubscription, getMySubscription } from './subscriptions'

vi.mock('./http', () => ({ apiFetch: vi.fn() }))

describe('account api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('getMySubscription returns the subscription', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ data: { id: 1 } })

    const subscription = await getMySubscription()

    expect(apiFetch).toHaveBeenCalledWith('/subscriptions/me')
    expect(subscription).toEqual({ id: 1 })
  })

  it('cancelSubscription sends a DELETE', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ data: { id: 1, status: 'canceled' } })

    const subscription = await cancelSubscription()

    expect(apiFetch).toHaveBeenCalledWith('/subscriptions/me', 'DELETE')
    expect(subscription).toEqual({ id: 1, status: 'canceled' })
  })

  it('getMyPayments returns the list of payments', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ data: [{ id: 1 }] })

    const payments = await getMyPayments()

    expect(apiFetch).toHaveBeenCalledWith('/payments/me')
    expect(payments).toEqual([{ id: 1 }])
  })
})
