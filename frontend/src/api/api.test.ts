import { beforeEach, describe, expect, it, vi } from 'vitest'
import { login, register } from './auth'
import { apiFetch } from './http'
import { getPlans } from './plans'
import { createCheckout } from './subscriptions'
import { getGenres, getTitle, getTitles } from './titles'

// fake apiFetch, we only check the path and what each function returns
vi.mock('./http', () => ({ apiFetch: vi.fn() }))

describe('api functions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('register sends the data to /auth/register', async () => {
    const data = { name: 'Andrea', lastName: 'Ramirez', email: 'a@a.com', password: 'Password123' }
    vi.mocked(apiFetch).mockResolvedValue({ message: 'ok' })

    await register(data)

    expect(apiFetch).toHaveBeenCalledWith('/auth/register', 'POST', data)
  })

  it('login sends the data to /auth/login', async () => {
    const data = { email: 'a@a.com', password: 'Password123' }
    vi.mocked(apiFetch).mockResolvedValue({ token: 'abc' })

    const response = await login(data)

    expect(apiFetch).toHaveBeenCalledWith('/auth/login', 'POST', data)
    expect(response).toEqual({ token: 'abc' })
  })

  it('getPlans returns the list of plans', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ data: [{ id: 1 }] })

    const plans = await getPlans()

    expect(apiFetch).toHaveBeenCalledWith('/plans')
    expect(plans).toEqual([{ id: 1 }])
  })

  it('createCheckout returns the Stripe url', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ data: { url: 'https://checkout.stripe.com/test' } })

    const url = await createCheckout(2)

    expect(apiFetch).toHaveBeenCalledWith('/subscriptions/checkout', 'POST', { planId: 2 })
    expect(url).toBe('https://checkout.stripe.com/test')
  })

  it('getTitles without filters calls /titles', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ data: [] })

    await getTitles()

    expect(apiFetch).toHaveBeenCalledWith('/titles')
  })

  it('getTitles adds the filters to the url', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ data: [] })

    await getTitles({ page: 2, limit: 18, type: 'movie', genreId: 3 })

    expect(apiFetch).toHaveBeenCalledWith('/titles?page=2&limit=18&type=movie&genreId=3')
  })

  it('getGenres returns the list of genres', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ data: [{ id: 1, name: 'Drama' }] })

    const genres = await getGenres()

    expect(apiFetch).toHaveBeenCalledWith('/genres')
    expect(genres).toEqual([{ id: 1, name: 'Drama' }])
  })

  it('getTitle returns one title', async () => {
    vi.mocked(apiFetch).mockResolvedValue({ data: { id: 5, name: 'Dark' } })

    const title = await getTitle('5')

    expect(apiFetch).toHaveBeenCalledWith('/titles/5')
    expect(title).toEqual({ id: 5, name: 'Dark' })
  })
})