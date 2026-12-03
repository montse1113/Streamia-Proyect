import type Stripe from "stripe";
import { UniqueConstraintError } from "sequelize";
import { getStripe } from "../conf/stripe.ts";
import sequelizeConnection from "../conf/sequelize.connection.ts";
import { Payment, Subscription } from "../models/index.ts";
import { HttpError } from "../errors/HttpError.ts";

export class WebhookService {
    // checks that the request really comes from Stripe, a fake or missing signature is a 400
    public verifyEvent(rawBody: Buffer, signature: string | undefined): Stripe.Event {
        const secret = process.env.STRIPE_WEBHOOK_SECRET;
        if (!secret) {
            throw new Error("STRIPE_WEBHOOK_SECRET is not defined");
        }
        if (!signature) {
            throw new HttpError(400, "Missing Stripe signature.");
        }
        try {
            return getStripe().webhooks.constructEvent(rawBody, signature, secret);
        } catch {
            throw new HttpError(400, "Invalid Stripe signature.");
        }
    }

    // only the events we need are handled, Stripe just needs a 200 for the rest
    public async handleEvent(event: Stripe.Event): Promise<void> {
        if (event.type === "checkout.session.completed") {
            await this.activateSubscription(event.id, event.data.object);
        }
    }
    
    private async activateSubscription(eventId: string, session: Stripe.Checkout.Session): Promise<void> {
        // idempotency: Stripe can send the same event more than once
        const alreadySaved = await Payment.findOne({ where: { stripeEventId: eventId } });
        if (alreadySaved) return;

        // some payment methods complete the checkout before the money arrives
        if (session.payment_status !== "paid") return;

        // the checkout saved our subscription id in the metadata
        const subscription = await Subscription.findByPk(Number(session.metadata?.subscriptionId));
        // an old event can't change a subscription that was already activated or canceled
        if (!subscription || subscription.status !== "pending") return;

        const stripeSubsId = typeof session.subscription === "string" ? session.subscription : (session.subscription?.id ?? null);

        let currentPeriodEnd: Date | null = null;
        if (stripeSubsId) {
            const stripeSubscription = await getStripe().subscriptions.retrieve(stripeSubsId);
            const periodEnd = stripeSubscription.items.data[0]?.current_period_end;
            if (periodEnd) currentPeriodEnd = new Date(periodEnd * 1000);
        }

        try {
            // both changes are saved together or not at all
            await sequelizeConnection.getSequelize().transaction(async (transaction) => {
                await subscription.update({ status: "active", stripeSubsId, currentPeriodEnd }, { transaction });
                await Payment.create(
                    {
                        subscriptionId: subscription.id,
                        userId: subscription.userId,
                        amount: ((session.amount_total ?? 0) / 100).toFixed(2),
                        currency: (session.currency ?? "mxn").toUpperCase(),
                        status: "succeeded",
                        stripeEventId: eventId,
                        paidAt: new Date(),
                    },
                    { transaction },
                );
            });
        } catch (error) {
            // the same event arrived twice at the same time, the unique stripe_event_id stopped the copy
            if (error instanceof UniqueConstraintError) return;
            throw error;
        }
    }
}
