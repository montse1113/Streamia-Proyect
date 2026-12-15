import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { getMyPayments } from '../api/payments'
import { cancelSubscription, getMySubscription } from '../api/subscriptions'
import { PaymentList } from '../components/PaymentList'
import { SubscriptionCard } from '../components/SubscriptionCard'
import { alertClass, loadingClass } from '../components/statusStyles'
import { useAuthStore } from '../store/authStore'
import type { Payment, Subscription } from '../types/subscription'

// Container: loads the subscription and the payments, and cancels the subscription
export function AccountPage() {
  const token = useAuthStore((state) => state.token)
  const [subscription, setSubscription] = useState<Subscription | null>(null)
  const [payments, setPayments] = useState<Payment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isCanceling, setIsCanceling] = useState(false)
  const [cancelError, setCancelError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    // Ignores the response if the user leaves the page before it arrives
    let ignore = false

    // both requests at the same time
    Promise.all([getMySubscription(), getMyPayments()])
      .then(([mySubscription, myPayments]) => {
        if (ignore) return
        setSubscription(mySubscription)
        setPayments(myPayments)
      })
      .catch(() => {
        if (!ignore) setError('Your account could not be loaded. Try again in a moment.')
      })
      .finally(() => {
        if (!ignore) setIsLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [token])

  async function handleCancel() {
    // the browser asks yes or no; if the user says no we stop here
    const confirmed = window.confirm('Cancel your subscription? You can keep watching until the end of the period you paid.')
    if (!confirmed) return

    setCancelError(null)
    setIsCanceling(true)

    try {
      // the API answers with the canceled subscription and the last day of access
      setSubscription(await cancelSubscription())
    } catch (err) {
      // 404: "You don't have an active subscription to cancel." comes from the API
      setCancelError(err instanceof Error ? err.message : 'Something went wrong. Please try again later.')
    } finally {
      setIsCanceling(false)
    }
  }

  // Without a session the API answers 401, so first we log in and then come back here
  if (!token) {
    return <Navigate to="/login" state={{ from: '/account' }} replace />
  }

  return (
    // section, not main: App.tsx already has the <main>
    <section>
      <h1 className="mb-6 text-3xl font-bold">My account</h1>

      {cancelError && (
        <p role="alert" className={`${alertClass} mb-6`}>
          {cancelError}
        </p>
      )}

      {isLoading && <p className={loadingClass}>Loading...</p>}
      {error && (
        <p role="alert" className={alertClass}>
          {error}
        </p>
      )}

      {!isLoading && !error && (
        <>
          <h2 className="mb-3 text-2xl font-bold">Subscription</h2>
          {subscription ? (
            <SubscriptionCard subscription={subscription} onCancel={handleCancel} isCanceling={isCanceling} />
          ) : (
            <p className="rounded-2xl bg-white p-6 shadow">
              You don't have a subscription yet.{' '}
              <Link to="/plans" className="font-medium text-indigo-600 hover:underline">
                See the plans
              </Link>
            </p>
          )}

          <h2 className="mt-8 mb-3 text-2xl font-bold">Payment history</h2>
          <PaymentList payments={payments} />
        </>
      )}
    </section>
  )
}
