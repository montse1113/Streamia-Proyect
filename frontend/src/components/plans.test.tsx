import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { Plan } from '../types/plan'
import { PlanCard } from './PlanCard'
import { PlanList } from './PlanList'

const basic: Plan = { id: 1, name: 'Basic', price: 99, maxQuality: 'HD', maxScreens: 1 }
const premium: Plan = { id: 2, name: 'Premium', price: 199, maxQuality: '4K', maxScreens: 4 }

describe('PlanCard', () => {
  it('shows the plan data', () => {
    render(<PlanCard plan={basic} onSubscribe={vi.fn()} isSubscribing={false} disabled={false} />)

    expect(screen.getByRole('heading', { name: 'Basic' })).toBeInTheDocument()
    expect(screen.getByText('$99.00')).toBeInTheDocument()
    expect(screen.getByText('Quality: HD')).toBeInTheDocument()
    expect(screen.getByText('Screens: 1')).toBeInTheDocument()
  })

  it('sends the plan id when the user clicks subscribe', async () => {
    const onSubscribe = vi.fn()
    render(<PlanCard plan={basic} onSubscribe={onSubscribe} isSubscribing={false} disabled={false} />)

    await userEvent.click(screen.getByRole('button', { name: 'Subscribe' }))

    expect(onSubscribe).toHaveBeenCalledWith(1)
  })

  it('shows that it is going to Stripe and disables the button', () => {
    render(<PlanCard plan={basic} onSubscribe={vi.fn()} isSubscribing={true} disabled={true} />)

    expect(screen.getByRole('button', { name: 'Redirecting to Stripe...' })).toBeDisabled()
  })
})

describe('PlanList', () => {
  it('shows all the plans ready to subscribe', () => {
    render(<PlanList plans={[basic, premium]} onSubscribe={vi.fn()} subscribingId={null} />)

    const buttons = screen.getAllByRole('button', { name: 'Subscribe' })
    expect(buttons).toHaveLength(2)
    buttons.forEach((button) => expect(button).toBeEnabled())
  })

  it('disables every plan while one is being sent', () => {
    render(<PlanList plans={[basic, premium]} onSubscribe={vi.fn()} subscribingId={2} />)

    expect(screen.getByRole('button', { name: 'Redirecting to Stripe...' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Subscribe' })).toBeDisabled()
  })
})