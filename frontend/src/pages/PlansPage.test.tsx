import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getPlans } from '../api/plans'
import { createCheckout } from '../api/subscriptions'
import { useAuthStore } from '../store/authStore'
import type { Plan } from '../types/plan'
import { PlansPage } from './PlansPage'

vi.mock('../api/plans', () => ({ getPlans: vi.fn() }))
vi.mock('../api/subscriptions', () => ({ createCheckout: vi.fn() }))

const basic: Plan = { id: 1, name: 'Basic', price: 99, maxQuality: 'HD', maxScreens: 1 }
const premium: Plan = { id: 2, name: 'Premium', price: 199, maxQuality: '4K', maxScreens: 4 }
const user = {
  id: 1,
  name: 'Andrea',
  lastName: 'Ramirez',
  email: 'andrea@streamia.test',
  role: 'customer' as const,
}

// fake login page that shows where it will go back
function FakeLogin() {
  const location = useLocation()
  return <p>Login page, back to {location.state.from}</p>
}

function renderPlans() {
  render(
    <MemoryRouter initialEntries={['/plans']}>
      <Routes>
        <Route path="/plans" element={<PlansPage />} />
        <Route path="/login" element={<FakeLogin />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('PlansPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useAuthStore.setState({ token: null, user: null })
    vi.mocked(getPlans).mockResolvedValue([basic, premium])
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads and shows the plans', async () => {
    renderPlans()

    expect(screen.getByText('Loading plans...')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Basic' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Premium' })).toBeInTheDocument()
  })

  it('shows an error when the plans can not be loaded', async () => {
    vi.mocked(getPlans).mockRejectedValue(new Error('down'))
    renderPlans()

    expect(await screen.findByRole('alert')).toHaveTextContent('The plans could not be loaded. Try again in a moment.')
  })

  it('shows a message when there are no plans', async () => {
    vi.mocked(getPlans).mockResolvedValue([])
    renderPlans()

    expect(await screen.findByText('There are no plans right now.')).toBeInTheDocument()
  })

  it('sends a guest to the login and comes back to plans', async () => {
    renderPlans()

    const buttons = await screen.findAllByRole('button', { name: 'Subscribe' })
    await userEvent.click(buttons[0])

    expect(screen.getByText('Login page, back to /plans')).toBeInTheDocument()
    expect(createCheckout).not.toHaveBeenCalled()
  })

  it('sends a user with a session to Stripe', async () => {
    useAuthStore.setState({ token: 'abc123', user })
    vi.mocked(createCheckout).mockResolvedValue('https://checkout.stripe.com/test')
    // fake location so the test does not leave the page
    vi.stubGlobal('location', { href: '' })
    renderPlans()

    const buttons = await screen.findAllByRole('button', { name: 'Subscribe' })
    await userEvent.click(buttons[0])

    expect(createCheckout).toHaveBeenCalledWith(1)
    await waitFor(() => expect(window.location.href).toBe('https://checkout.stripe.com/test'))
    expect(screen.getByRole('button', { name: 'Redirecting to Stripe...' })).toBeDisabled()
  })

  it('shows the error of the checkout and enables the buttons again', async () => {
    useAuthStore.setState({ token: 'abc123', user })
    vi.mocked(createCheckout).mockRejectedValue(new Error('You already have an active subscription.'))
    renderPlans()

    const buttons = await screen.findAllByRole('button', { name: 'Subscribe' })
    await userEvent.click(buttons[0])

    expect(await screen.findByRole('alert')).toHaveTextContent('You already have an active subscription.')
    screen.getAllByRole('button', { name: 'Subscribe' }).forEach((button) => expect(button).toBeEnabled())
  })

  it('shows a default error when the error has no message', async () => {
    useAuthStore.setState({ token: 'abc123', user })
    vi.mocked(createCheckout).mockRejectedValue('unknown')
    renderPlans()

    const buttons = await screen.findAllByRole('button', { name: 'Subscribe' })
    await userEvent.click(buttons[0])

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Please try again later.')
  })
})