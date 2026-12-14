import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import type { Payment, Subscription } from '../types/subscription'
import { PaymentList } from './PaymentList'
import { SubscriptionCard } from './SubscriptionCard'

const active: Subscription = {
  id: 1,
  status: 'active',
  currentPeriodEnd: '2027-01-15T12:00:00.000Z',
  plan: { id: 2, name: 'Premium', price: 199, maxQuality: '4K', maxScreens: 4 },
}

function renderCard(subscription: Subscription, onCancel = vi.fn(), isCanceling = false) {
  render(<SubscriptionCard subscription={subscription} onCancel={onCancel} isCanceling={isCanceling} />, {
    wrapper: MemoryRouter,
  })
}

describe('SubscriptionCard', () => {
  it('shows the active plan and the next payment', () => {
    renderCard(active)

    expect(screen.getByRole('heading', { name: 'Premium' })).toBeInTheDocument()
    expect(screen.getByText('Active')).toBeInTheDocument()
    expect(screen.getByText('$199.00 MXN / month · 4K · 4 screens')).toBeInTheDocument()
    expect(screen.getByText('Next payment: January 15, 2027')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'See the plans' })).not.toBeInTheDocument()
  })

  it('calls onCancel when the user clicks cancel', async () => {
    const onCancel = vi.fn()
    renderCard(active, onCancel)

    await userEvent.click(screen.getByRole('button', { name: 'Cancel subscription' }))

    expect(onCancel).toHaveBeenCalled()
  })

  it('disables the button while it is canceling', () => {
    renderCard(active, vi.fn(), true)

    expect(screen.getByRole('button', { name: 'Canceling...' })).toBeDisabled()
  })

  it('shows until when a canceled plan can be used', () => {
    renderCard({ ...active, status: 'canceled' })

    expect(screen.getByText('Canceled')).toBeInTheDocument()
    expect(screen.getByText('You can keep watching until January 15, 2027.')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See the plans' })).toHaveAttribute('href', '/plans')
  })

  it('shows a plan with a pending payment', () => {
    renderCard({ ...active, status: 'past_due' })

    expect(screen.getByText('Payment pending')).toBeInTheDocument()
  })

  it('shows an expired plan', () => {
    renderCard({ ...active, status: 'expired' })

    expect(screen.getByText('Expired')).toBeInTheDocument()
  })
})

describe('PaymentList', () => {
  it('shows a message when there are no payments', () => {
    render(<PaymentList payments={[]} />)

    expect(screen.getByText('You have no payments yet.')).toBeInTheDocument()
  })

  it('shows one row per payment', () => {
    const payments: Payment[] = [
      { id: 2, amount: 199, currency: 'mxn', status: 'succeeded', paidAt: '2026-12-15T12:00:00.000Z', planName: 'Premium' },
      { id: 1, amount: 99, currency: 'mxn', status: 'refunded', paidAt: null, planName: null },
    ]
    render(<PaymentList payments={payments} />)

    // the header row plus two payments
    expect(screen.getAllByRole('row')).toHaveLength(3)
    expect(screen.getByText('December 15, 2026')).toBeInTheDocument()
    expect(screen.getByText('$199.00 MXN')).toBeInTheDocument()
    expect(screen.getByText('Paid')).toBeInTheDocument()
    expect(screen.getByText('Refunded')).toBeInTheDocument()
    // no date and no plan show a dash
    expect(screen.getAllByText('—')).toHaveLength(2)
  })
})
