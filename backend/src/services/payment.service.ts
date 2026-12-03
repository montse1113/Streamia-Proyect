import { Payment, Plan, Subscription } from "../models/index.ts";
import type { IPayment } from "../models/Payment.ts";
import { PaymentResponseDto } from "../dtos/payments/PaymentResponseDto.ts";

type PaymentWithPlan = IPayment & { Subscription?: { plan?: { name: string } } };

export class PaymentService {
    // userId always comes from the token, so a user only sees their own payments
    public async listMine(userId: number): Promise<PaymentResponseDto[]> {
        const payments = (await Payment.findAll({
            where: { userId },
            include: [{ model: Subscription, attributes: ["id"], include: [{ model: Plan, as: "plan", attributes: ["name"] }] }],
            order: [["paidAt", "DESC"], ["id", "DESC"]],
        })) as PaymentWithPlan[];

        return payments.map((payment) =>
            PaymentResponseDto.create({
                id: payment.id,
                amount: payment.amount,
                currency: payment.currency,
                status: payment.status,
                paidAt: payment.paidAt,
                planName: payment.Subscription?.plan?.name ?? null,
            }),
        );
    }
}
