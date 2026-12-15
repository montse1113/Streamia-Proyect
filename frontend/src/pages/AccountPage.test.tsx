import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getMyPayments } from '../api/payments'
import { cancelSubscription, getMySubscription } from '../api/subscriptions'
import { useAuthStore } from '../store/authStore'
import type { Subscription } from '../types/subscription'
import { AccountPage } from './AccountPage'

vi.mock('../api/payments', () => ({ getMyPayments: vi.fn() }))
vi.mock('../api/subscriptions', () => ({ getMySubscription: vi.fn(), cancelSubscription: vi.fn() }))

const user = {
  id: 1,
  name: 'Andrea',
  lastName: 'Ramirez',
  email: 'andrea@streamia.test',
  role: 'customer' as const,
}
const active: Subscription = {
  id: 1,
  status: 'active',
  currentPeriodEnd: '2027-01-15T12:00:00.000Z',
  plan: { id: 2, name: 'Premium', price: 199, maxQuality: '4K', maxScreens: 4 },
}
const payment = {
  id: 1,
  amount: 199,
  currency: 'mxn',
  status: 'succeeded' as const,
  paidAt: '2026-12-15T12:00:00.000Z',
  planName: 'Premium',
}

// fake login page that shows where it will go back
function FakeLogin() {
  const location = useLocation()
  return <p>Login page, back to {location.state.from}</p>
}

function renderAccount() {
  return render(
    <MemoryRouter initialEntries={['/account']}>
      <Routes>
        <Route path="/account" element={<AccountPage />} />
        <Route path="/login" element={<FakeLogin />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('AccountPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({ token: 'abc123', user })
    vi.mocked(getMySubscription).mockResolvedValue(active)
    vi.mocked(getMyPayments).mockResolvedValue([payment])
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('sends a guest to the login and comes back to the account', () => {
    useAuthStore.setState({ token: null, user: null })
    renderAccount()

    expect(screen.getByText('Login page, back to /account')).toBeInTheDocument()
    expect(getMySubscription).not.toHaveBeenCalled()
  })

  it('loads the subscription and the payments', async () => {
    renderAccount()

    expect(screen.getByText('Loading...')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Premium' })).toBeInTheDocument()
    expect(screen.getByText('December 15, 2026')).toBeInTheDocument()
  })

  it('offers the plans when the user has no subscription', async () => {
    vi.mocked(getMySubscription).mockResolvedValue(null)
    vi.mocked(getMyPayments).mockResolvedValue([])
    renderAccount()

    expect(await screen.findByText(/You don't have a subscription yet/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See the plans' })).toHaveAttribute('href', '/plans')
    expect(screen.getByText('You have no payments yet.')).toBeInTheDocument()
  })

  it('shows an error when the account can not be loaded', async () => {
    vi.mocked(getMyPayments).mockRejectedValue(new Error('down'))
    renderAccount()

    expect(await screen.findByRole('alert')).toHaveTextContent('Your account could not be loaded. Try again in a moment.')
  })

  it('cancels after the user confirms', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.mocked(cancelSubscription).mockResolvedValue({ ...active, status: 'canceled' })
    renderAccount()

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel subscription' }))

    expect(window.confirm).toHaveBeenCalled()
    expect(cancelSubscription).toHaveBeenCalled()
    expect(await screen.findByText('You can keep watching until January 15, 2027.')).toBeInTheDocument()
    expect(screen.getByText('Canceled')).toBeInTheDocument()
  })

  it('does not cancel when the user says no', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    renderAccount()

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel subscription' }))

    expect(cancelSubscription).not.toHaveBeenCalled()
    expect(screen.getByText('Active')).toBeInTheDocument()
  })

  it('shows the error of the API when canceling fails', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.mocked(cancelSubscription).mockRejectedValue(new Error("You don't have an active subscription to cancel."))
    renderAccount()

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel subscription' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("You don't have an active subscription to cancel.")
    expect(screen.getByRole('button', { name: 'Cancel subscription' })).toBeEnabled()
  })

  it('shows a default error when the error has no message', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.mocked(cancelSubscription).mockRejectedValue('unknown')
    renderAccount()

    await userEvent.click(await screen.findByRole('button', { name: 'Cancel subscription' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Please try again later.')
  })

  it('ignores the answer if the user leaves the page', async () => {
    const { unmount } = renderAccount()

    unmount()
    await Promise.resolve()

    expect(getMySubscription).toHaveBeenCalled()
  })
})
