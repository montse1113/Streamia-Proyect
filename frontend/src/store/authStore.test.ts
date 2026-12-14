import { beforeEach, describe, expect, it, vi } from 'vitest'
import { login } from '../api/auth'
import { useAuthStore } from './authStore'

// we replace the real API call with a fake one
vi.mock('../api/auth', () => ({ login: vi.fn() }))

const user = {
  id: 1,
  name: 'Andrea',
  lastName: 'Ramirez',
  email: 'andrea@streamia.test',
  role: 'customer' as const,
}
const loginData = { email: user.email, password: 'Password123' }

describe('authStore', () => {
  // each test starts without a session
  beforeEach(() => {
    useAuthStore.setState({ token: null, user: null })
    vi.clearAllMocks()
  })

  it('starts without a session', () => {
    expect(useAuthStore.getState().token).toBeNull()
    expect(useAuthStore.getState().user).toBeNull()
  })

  it('saves the token and the user after login', async () => {
    vi.mocked(login).mockResolvedValue({ token: 'abc123', user })

    await useAuthStore.getState().login(loginData)

    expect(login).toHaveBeenCalledWith(loginData)
    expect(useAuthStore.getState().token).toBe('abc123')
    expect(useAuthStore.getState().user).toEqual(user)
  })

  it('keeps no session when the login fails', async () => {
    vi.mocked(login).mockRejectedValue(new Error('Invalid email or password'))

    await expect(useAuthStore.getState().login(loginData)).rejects.toThrow('Invalid email or password')
    expect(useAuthStore.getState().token).toBeNull()
  })

  it('clears the session on logout', () => {
    useAuthStore.setState({ token: 'abc123', user })

    useAuthStore.getState().logout()

    expect(useAuthStore.getState().token).toBeNull()
    expect(useAuthStore.getState().user).toBeNull()
  })
})
