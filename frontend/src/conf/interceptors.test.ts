import { AxiosError, type AxiosAdapter } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuthStore } from '../store/authStore'
import { client } from './axios'
import './interceptors'

const user = {
  id: 1,
  name: 'Andrea',
  lastName: 'Ramirez',
  email: 'andrea@streamia.test',
  role: 'customer' as const,
}

// fake adapter: answers 200 without sending a real request
const okAdapter: AxiosAdapter = async (config) => ({
  data: {},
  status: 200,
  statusText: 'OK',
  headers: {},
  config,
})

// fake adapter: answers with an error status
function errorAdapter(status: number): AxiosAdapter {
  return async (config) => {
    throw new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, undefined, {
      data: {},
      status,
      statusText: '',
      headers: {},
      config,
    })
  }
}

describe('axios interceptors', () => {
  beforeEach(() => {
    useAuthStore.setState({ token: null, user: null })
    // fake window.location so the test does not change the page
    vi.stubGlobal('location', { assign: vi.fn() })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('adds the token when there is a session', async () => {
    useAuthStore.setState({ token: 'abc123', user })
    client.defaults.adapter = okAdapter

    const response = await client.get('/titles')

    expect(response.config.headers.Authorization).toBe('Bearer abc123')
  })

  it('does not add the token without a session', async () => {
    client.defaults.adapter = okAdapter

    const response = await client.get('/titles')

    expect(response.config.headers.Authorization).toBeUndefined()
  })

  it('logs out and goes to login on a 401 with a token', async () => {
    useAuthStore.setState({ token: 'expired', user })
    client.defaults.adapter = errorAdapter(401)

    await expect(client.get('/subscriptions/me')).rejects.toBeInstanceOf(AxiosError)

    expect(useAuthStore.getState().token).toBeNull()
    expect(window.location.assign).toHaveBeenCalledWith('/login')
  })

  it('does nothing on a 401 without a token (wrong password)', async () => {
    client.defaults.adapter = errorAdapter(401)

    await expect(client.post('/auth/login')).rejects.toBeInstanceOf(AxiosError)

    expect(window.location.assign).not.toHaveBeenCalled()
  })

  it('keeps the session on other errors', async () => {
    useAuthStore.setState({ token: 'abc123', user })
    client.defaults.adapter = errorAdapter(500)

    await expect(client.get('/titles')).rejects.toBeInstanceOf(AxiosError)

    expect(useAuthStore.getState().token).toBe('abc123')
    expect(window.location.assign).not.toHaveBeenCalled()
  })
})