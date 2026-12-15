import type { Payment } from '../types/subscription'
import { formatDate, formatMoney } from '../utils/format'

interface PaymentListProps {
  payments: Payment[]
}

const statusText: Record<Payment['status'], string> = {
  succeeded: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded',
}

// Shows the payments it receives, the API already sends them newest first
export function PaymentList({ payments }: PaymentListProps) {
  if (payments.length === 0) {
    return <p className="rounded-2xl bg-white p-6 text-slate-600 shadow">You have no payments yet.</p>
  }

  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 text-slate-600">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Date</th>
            <th scope="col" className="px-4 py-3 font-medium">Plan</th>
            <th scope="col" className="px-4 py-3 font-medium">Amount</th>
            <th scope="col" className="px-4 py-3 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((payment) => (
            <tr key={payment.id} className="border-b border-slate-100 last:border-0">
              <td className="px-4 py-3">{formatDate(payment.paidAt)}</td>
              <td className="px-4 py-3">{payment.planName ?? '—'}</td>
              <td className="px-4 py-3">{formatMoney(payment.amount, payment.currency)}</td>
              <td className="px-4 py-3">{statusText[payment.status]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
