import { beforeEach, describe, expect, it, vi } from 'vitest'
import { client } from '../conf/axios'
import { ApiError, apiFetch } from './http'

// fake Axios client, so no real request is sent
vi.mock('../conf/axios', () => ({ client: { request: vi.fn() } }))

// builds an error like the one Axios throws when the API answers with an error
function apiError(status: number, data: unknown) {
  return { isAxiosError: true, response: { status, data } }
}

describe('apiFetch', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns the data of the response', async () => {
    vi.mocked(client.request).mockResolvedValue({ data: { ok: true } })

    const data = await apiFetch('/plans')

    expect(data).toEqual({ ok: true })
    expect(client.request).toHaveBeenCalledWith({ url: '/plans', method: 'GET', data: undefined })
  })

  it('sends the method and the body', async () => {
    vi.mocked(client.request).mockResolvedValue({ data: {} })

    await apiFetch('/auth/login', 'POST', { email: 'a@a.com' })

    expect(client.request).toHaveBeenCalledWith({ url: '/auth/login', method: 'POST', data: { email: 'a@a.com' } })
  })

  it('joins the messages of a 400 error list', async () => {
    vi.mocked(client.request).mockRejectedValue(
      apiError(400, { errors: [{ message: 'Email is required.' }, { message: 'Password is required.' }] }),
    )

    await expect(apiFetch('/auth/register')).rejects.toMatchObject({
      status: 400,
      message: 'Email is required. Password is required.',
    })
  })

  it('uses the message of a 401 error', async () => {
    vi.mocked(client.request).mockRejectedValue(apiError(401, { message: 'Invalid email or password' }))

    const promise = apiFetch('/auth/login')

    await expect(promise).rejects.toBeInstanceOf(ApiError)
    await expect(promise).rejects.toMatchObject({ status: 401, message: 'Invalid email or password' })
  })

  it('uses a default message when the body has no message', async () => {
    vi.mocked(client.request).mockRejectedValue(apiError(500, null))

    await expect(apiFetch('/plans')).rejects.toMatchObject({
      status: 500,
      message: 'Something went wrong. Please try again later.',
    })
  })

  it('returns status 0 when there is no connection', async () => {
    vi.mocked(client.request).mockRejectedValue(new Error('Network Error'))

    await expect(apiFetch('/plans')).rejects.toMatchObject({
      status: 0,
      message: 'We could not connect. Check your internet connection and try again.',
    })
  })
})
