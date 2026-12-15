// Shared helpers to show dates and money the same way in every page

// "2026-12-15T12:00:00.000Z" -> "December 15, 2026"
export function formatDate(value: string | null) {
    if (!value) return '—'
    return new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

// 199, "mxn" -> "$199.00 MXN"
export function formatMoney(amount: number, currency: string) {
    return `$${amount.toFixed(2)} ${currency.toUpperCase()}`
}
