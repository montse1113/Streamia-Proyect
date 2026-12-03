import request from "supertest";
import { app } from "../helpers/testApp.ts";
import { JwtAdapter } from "../../src/adapters/jwt.adapter.ts";
import { Payment, Subscription } from "../../src/models/index.ts";
import sequelizeConnection from "../../src/conf/sequelize.connection.ts";

const ADMIN_ID = 1; // seed users of schema.sql
const CUSTOMER_ID = 2;
let customerToken: string;

async function createPayment(userId: number, planId: number, eventId: string, paidAt: Date) {
    const subscription = await Subscription.create({ userId, planId, status: "active" });
    await Payment.create({
        subscriptionId: subscription.id,
        userId,
        amount: "149.00",
        currency: "MXN",
        status: "succeeded",
        stripeEventId: eventId,
        paidAt,
    });
}

async function cleanUp() {
    // payments first because they point to the subscription
    await Payment.destroy({ where: { userId: [ADMIN_ID, CUSTOMER_ID] } });
    await Subscription.destroy({ where: { userId: [ADMIN_ID, CUSTOMER_ID] } });
}

beforeAll(async () => {
    customerToken = await new JwtAdapter().sign({ id: CUSTOMER_ID, role: "customer" });
    await cleanUp();
    await createPayment(CUSTOMER_ID, 1, "evt_test_payment_old", new Date("2026-10-01T00:00:00Z"));
    await createPayment(CUSTOMER_ID, 2, "evt_test_payment_new", new Date("2026-11-01T00:00:00Z"));
    await createPayment(ADMIN_ID, 3, "evt_test_payment_other", new Date("2026-11-15T00:00:00Z"));
});

afterAll(async () => {
    await cleanUp();
    await sequelizeConnection.disconnect();
});

describe("GET /api/v1/payments/me", () => {
    it("returns 401 without a token", async () => {
        const res = await request(app).get("/api/v1/payments/me");

        expect(res.status).toBe(401);
    });

    it("returns only the payments of the token owner, newest first", async () => {
        const res = await request(app).get("/api/v1/payments/me").set("Authorization", `Bearer ${customerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(2);
        expect(res.body.data[0].planName).toBe("Standard");
        expect(res.body.data[1].planName).toBe("Basic");
        expect(res.body.data[0].amount).toBe(149);
    });

    it("does not return the Stripe event id", async () => {
        const res = await request(app).get("/api/v1/payments/me").set("Authorization", `Bearer ${customerToken}`);

        expect(res.body.data[0].stripeEventId).toBeUndefined();
        expect(res.body.data[0].userId).toBeUndefined();
    });
});
