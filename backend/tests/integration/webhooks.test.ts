import request from "supertest";
import Stripe from "stripe";
import { app } from "../helpers/testApp.ts";
import { Payment, Subscription } from "../../src/models/index.ts";
import sequelizeConnection from "../../src/conf/sequelize.connection.ts";

// the signature check is real, only the call that reads the subscription from Stripe is fake
const { retrieveSubscription } = vi.hoisted(() => ({ retrieveSubscription: vi.fn() }));
vi.mock("../../src/conf/stripe.ts", async () => {
    const { default: RealStripe } = await vi.importActual<typeof import("stripe")>("stripe");
    const realStripe = new RealStripe("sk_test_fake");
    return {
        getStripe: () => ({ webhooks: realStripe.webhooks, subscriptions: { retrieve: retrieveSubscription } }),
    };
});

const SECRET = "whsec_test_secret";
const CUSTOMER_ID = 2; // seed customer of schema.sql
const PERIOD_END = 1798761600; // 2027-01-01 in seconds, like Stripe sends it
const stripe = new Stripe("sk_test_fake");
let subscriptionId: number;

process.env.STRIPE_WEBHOOK_SECRET = SECRET;

function checkoutEvent(eventId: string, type = "checkout.session.completed", paymentStatus = "paid") {
    return JSON.stringify({
        id: eventId,
        object: "event",
        type,
        data: {
            object: {
                object: "checkout.session",
                metadata: { subscriptionId: String(subscriptionId) },
                subscription: "sub_test_webhook",
                payment_status: paymentStatus,
                amount_total: 14900,
                currency: "mxn",
            },
        },
    });
}

function sendEvent(payload: string, secret = SECRET) {
    const signature = stripe.webhooks.generateTestHeaderString({ payload, secret });
    return request(app)
        .post("/api/v1/webhooks/stripe")
        .set("Content-Type", "application/json")
        .set("stripe-signature", signature)
        .send(payload);
}

beforeEach(async () => {
    retrieveSubscription.mockReset();
    retrieveSubscription.mockResolvedValue({ items: { data: [{ current_period_end: PERIOD_END }] } });
    const subscription = await Subscription.create({ userId: CUSTOMER_ID, planId: 2 });
    subscriptionId = subscription.id;
});

afterEach(async () => {
    // payments first because they point to the subscription
    await Payment.destroy({ where: { userId: CUSTOMER_ID } });
    await Subscription.destroy({ where: { userId: CUSTOMER_ID } });
});

afterAll(async () => {
    await sequelizeConnection.disconnect();
});

describe("POST /api/v1/webhooks/stripe", () => {
    it("returns 400 without a signature", async () => {
        const res = await request(app)
            .post("/api/v1/webhooks/stripe")
            .set("Content-Type", "application/json")
            .send(checkoutEvent("evt_test_no_signature"));

        expect(res.status).toBe(400);
        expect(res.body.message).toBe("Missing Stripe signature.");
    });

    it("returns 400 with a fake signature and does not activate anything", async () => {
        const res = await sendEvent(checkoutEvent("evt_test_fake"), "whsec_wrong_secret");

        expect(res.status).toBe(400);
        expect(res.body.message).toBe("Invalid Stripe signature.");

        const subscription = await Subscription.findByPk(subscriptionId);
        expect(subscription?.status).toBe("pending");
    });

    it("activates the subscription and saves the payment", async () => {
        const res = await sendEvent(checkoutEvent("evt_test_completed"));

        expect(res.status).toBe(200);

        const subscription = await Subscription.findByPk(subscriptionId);
        expect(subscription?.status).toBe("active");
        expect(subscription?.stripeSubsId).toBe("sub_test_webhook");
        expect(subscription?.currentPeriodEnd?.getTime()).toBe(PERIOD_END * 1000);

        const payment = await Payment.findOne({ where: { stripeEventId: "evt_test_completed" } });
        expect(payment?.subscriptionId).toBe(subscriptionId);
        expect(payment?.userId).toBe(CUSTOMER_ID);
        expect(Number(payment?.amount)).toBe(149);
        expect(payment?.currency).toBe("MXN");
        expect(payment?.status).toBe("succeeded");
    });

    it("saves only one payment when Stripe sends the same event twice", async () => {
        const payload = checkoutEvent("evt_test_repeated");

        const first = await sendEvent(payload);
        const second = await sendEvent(payload);

        expect(first.status).toBe(200);
        expect(second.status).toBe(200);
        expect(await Payment.count({ where: { stripeEventId: "evt_test_repeated" } })).toBe(1);
        expect(retrieveSubscription).toHaveBeenCalledTimes(1);
    });

    it("does not activate a checkout that is not paid yet", async () => {
        const res = await sendEvent(checkoutEvent("evt_test_unpaid", "checkout.session.completed", "unpaid"));

        expect(res.status).toBe(200);

        const subscription = await Subscription.findByPk(subscriptionId);
        expect(subscription?.status).toBe("pending");
        expect(await Payment.count({ where: { userId: CUSTOMER_ID } })).toBe(0);
    });

    it("does not change a subscription that is no longer pending", async () => {
        await Subscription.update({ status: "canceled" }, { where: { id: subscriptionId } });

        const res = await sendEvent(checkoutEvent("evt_test_old"));

        expect(res.status).toBe(200);

        const subscription = await Subscription.findByPk(subscriptionId);
        expect(subscription?.status).toBe("canceled");
        expect(await Payment.count({ where: { userId: CUSTOMER_ID } })).toBe(0);
    });

    it("answers 200 to other events without changing anything", async () => {
        const res = await sendEvent(checkoutEvent("evt_test_other", "customer.created"));

        expect(res.status).toBe(200);

        const subscription = await Subscription.findByPk(subscriptionId);
        expect(subscription?.status).toBe("pending");
        expect(await Payment.count({ where: { userId: CUSTOMER_ID } })).toBe(0);
    });
});
