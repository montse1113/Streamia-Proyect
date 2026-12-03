type PaymentData = {
    id: number;
    amount: string | number;
    currency: string;
    status: string;
    paidAt: Date | null;
    planName: string | null;
};

// never includes the Stripe event id
export class PaymentResponseDto {
    private constructor(
        public readonly id: number,
        public readonly amount: number,
        public readonly currency: string,
        public readonly status: string,
        public readonly paidAt: Date | null,
        public readonly planName: string | null,
    ) {}

    public static create(payment: PaymentData): PaymentResponseDto {
        // MySQL returns DECIMAL columns as strings
        return new PaymentResponseDto(
            payment.id,
            Number(payment.amount),
            payment.currency,
            payment.status,
            payment.paidAt,
            payment.planName,
        );
    }
}
