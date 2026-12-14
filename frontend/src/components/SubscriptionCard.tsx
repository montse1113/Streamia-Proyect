import { Link } from 'react-router-dom'
import type { Subscription } from '../types/subscription'
import { formatDate, formatMoney } from '../utils/format'

interface SubscriptionCardProps {
  subscription: Subscription
  onCancel: () => void
  isCanceling: boolean
}

// Text and color for each status
const statusLabels: Record<Subscription['status'], { text: string, className: string }> = {
  active: { text: 'Active', className: 'bg-green-100 text-green-800' },
  past_due: { text: 'Payment pending', className: 'bg-yellow-100 text-yellow-800' },
  canceled: { text: 'Canceled', className: 'bg-slate-200 text-slate-700' },
  expired: { text: 'Expired', className: 'bg-slate-200 text-slate-700' },
}

// Only shows the subscription, the page decides what cancel does
export function SubscriptionCard({ subscription, onCancel, isCanceling }: SubscriptionCardProps) {
  const { plan, status, currentPeriodEnd } = subscription
  const label = statusLabels[status]

  return (
    <article className="rounded-2xl bg-white p-6 shadow">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">{plan.name}</h2>
        <span className={`rounded-full px-3 py-1 text-sm font-medium ${label.className}`}>{label.text}</span>
      </div>
      <p className="mt-1 text-slate-600">
        {formatMoney(plan.price, 'mxn')} / month · {plan.maxQuality} · {plan.maxScreens} screens
      </p>

      {status === 'active' && (
        <>
          <p className="mt-4">Next payment: {formatDate(currentPeriodEnd)}</p>
          <button
            type="button"
            onClick={onCancel}
            disabled={isCanceling}
            className="mt-4 rounded-lg border border-red-600 px-4 py-2 font-medium text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isCanceling ? 'Canceling...' : 'Cancel subscription'}
          </button>
        </>
      )}

      {/* after canceling Stripe does not charge again, but the user keeps the paid days */}
      {status === 'canceled' && (
        <p className="mt-4">You can keep watching until {formatDate(currentPeriodEnd)}.</p>
      )}

      {status !== 'active' && (
        <Link to="/plans" className="mt-4 inline-block font-medium text-indigo-600 hover:underline">
          See the plans
        </Link>
      )}
    </article>
  )
}
