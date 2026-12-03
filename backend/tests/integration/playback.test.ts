import request from "supertest";
import { app } from "../helpers/testApp.ts";
import { JwtAdapter } from "../../src/adapters/jwt.adapter.ts";
import { Subscription, WatchProgress } from "../../src/models/index.ts";
import sequelizeConnection from "../../src/conf/sequelize.connection.ts";

const CUSTOMER_ID = 2; // seed customer of schema.sql
const MOVIE_ID = 1;
const SERIES_ID = 16; // The Open Lab, episodes 1 to 4
const EPISODE_ID = 1;
let customerToken: string;

beforeAll(async () => {
    customerToken = await new JwtAdapter().sign({ id: CUSTOMER_ID, role: "customer" });
});

beforeEach(async () => {
    await WatchProgress.destroy({ where: { userId: CUSTOMER_ID } });
    await Subscription.destroy({ where: { userId: CUSTOMER_ID } });
    await Subscription.create({ userId: CUSTOMER_ID, planId: 1, status: "active" });
});

afterAll(async () => {
    await WatchProgress.destroy({ where: { userId: CUSTOMER_ID } });
    await Subscription.destroy({ where: { userId: CUSTOMER_ID } });
    await sequelizeConnection.disconnect();
});

describe("GET /api/v1/playback/:titleId", () => {
    it("returns 401 without a token", async () => {
        const res = await request(app).get(`/api/v1/playback/${MOVIE_ID}`);

        expect(res.status).toBe(401);
    });

    it("returns 403 without an active subscription", async () => {
        await Subscription.update({ status: "canceled" }, { where: { userId: CUSTOMER_ID } });

        const res = await request(app).get(`/api/v1/playback/${MOVIE_ID}`).set("Authorization", `Bearer ${customerToken}`);

        expect(res.status).toBe(403);
        expect(res.body.data).toBeUndefined();
    });

    it("keeps access after canceling until the paid period ends", async () => {
        const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        await Subscription.update({ status: "canceled", currentPeriodEnd: nextMonth }, { where: { userId: CUSTOMER_ID } });

        const res = await request(app).get(`/api/v1/playback/${MOVIE_ID}`).set("Authorization", `Bearer ${customerToken}`);

        expect(res.status).toBe(200);
    });

    it("returns 403 when the paid period already ended", async () => {
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
        await Subscription.update({ currentPeriodEnd: yesterday }, { where: { userId: CUSTOMER_ID } });

        const res = await request(app).get(`/api/v1/playback/${MOVIE_ID}`).set("Authorization", `Bearer ${customerToken}`);

        expect(res.status).toBe(403);
    });

    it("returns the video of a movie and starts at 0", async () => {
        const res = await request(app).get(`/api/v1/playback/${MOVIE_ID}`).set("Authorization", `Bearer ${customerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.data.titleId).toBe(MOVIE_ID);
        expect(res.body.data.episodeId).toBeNull();
        expect(res.body.data.videoUrl).toEqual(expect.any(String));
        expect(res.body.data.positionSec).toBe(0);
    });

    it("returns the video of an episode of a series", async () => {
        const res = await request(app)
            .get(`/api/v1/playback/${SERIES_ID}?episodeId=${EPISODE_ID}`)
            .set("Authorization", `Bearer ${customerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.data.episodeId).toBe(EPISODE_ID);
        expect(res.body.data.videoUrl).toEqual(expect.any(String));
    });

    it("returns 400 when a series has no episode", async () => {
        const res = await request(app).get(`/api/v1/playback/${SERIES_ID}`).set("Authorization", `Bearer ${customerToken}`);

        expect(res.status).toBe(400);
    });

    it("returns 404 when the title does not exist", async () => {
        const res = await request(app).get("/api/v1/playback/999").set("Authorization", `Bearer ${customerToken}`);

        expect(res.status).toBe(404);
    });

    it("returns 404 when the episode is not part of the series", async () => {
        const res = await request(app)
            .get(`/api/v1/playback/${SERIES_ID}?episodeId=999`)
            .set("Authorization", `Bearer ${customerToken}`);

        expect(res.status).toBe(404);
    });
});

describe("PUT /api/v1/playback/:titleId/progress", () => {
    it("returns 401 without a token", async () => {
        const res = await request(app).put(`/api/v1/playback/${MOVIE_ID}/progress`).send({ positionSec: 30 });

        expect(res.status).toBe(401);
    });

    it("returns 400 when the position is not valid", async () => {
        const res = await request(app)
            .put(`/api/v1/playback/${MOVIE_ID}/progress`)
            .set("Authorization", `Bearer ${customerToken}`)
            .send({ positionSec: -5 });

        expect(res.status).toBe(400);
        expect(res.body.errors[0].field).toBe("positionSec");
    });

    it("saves the progress and the next playback starts there", async () => {
        const save = await request(app)
            .put(`/api/v1/playback/${MOVIE_ID}/progress`)
            .set("Authorization", `Bearer ${customerToken}`)
            .send({ positionSec: 120 });

        expect(save.status).toBe(200);
        expect(save.body.data.positionSec).toBe(120);

        const res = await request(app).get(`/api/v1/playback/${MOVIE_ID}`).set("Authorization", `Bearer ${customerToken}`);
        expect(res.body.data.positionSec).toBe(120);
    });

    it("updates the same row instead of adding a new one", async () => {
        const send = (positionSec: number) =>
            request(app)
                .put(`/api/v1/playback/${MOVIE_ID}/progress`)
                .set("Authorization", `Bearer ${customerToken}`)
                .send({ positionSec });

        await send(60);
        await send(90);

        const rows = await WatchProgress.findAll({ where: { userId: CUSTOMER_ID, titleId: MOVIE_ID } });
        expect(rows).toHaveLength(1);
        expect(rows[0]?.positionSec).toBe(90);
    });

    it("takes the user from the token and ignores a userId in the body", async () => {
        await request(app)
            .put(`/api/v1/playback/${SERIES_ID}/progress`)
            .set("Authorization", `Bearer ${customerToken}`)
            .send({ userId: 1, episodeId: EPISODE_ID, positionSec: 45 });

        expect(await WatchProgress.count({ where: { userId: 1 } })).toBe(0);
        const row = await WatchProgress.findOne({ where: { userId: CUSTOMER_ID, episodeId: EPISODE_ID } });
        expect(row?.positionSec).toBe(45);
    });
});
