import request from "supertest";
import { app } from "../helpers/testApp.ts";
import { User } from "../../src/models/index.ts";
import sequelizeConnection from "../../src/conf/sequelize.connection.ts";

const email = `test_${Date.now()}@streamia.test`;
const password = "Password123";

afterAll(async () => {
    await User.destroy({ where: { email } });
    await sequelizeConnection.disconnect();
});

describe("POST /api/v1/auth/register", () => {
    it("creates a customer and does not return the password", async () => {
        const res = await request(app)
            .post("/api/v1/auth/register")
            .send({ name: "Test", lastName: "User", email, password, role: "admin" });

        expect(res.status).toBe(201);
        expect(res.body.user.email).toBe(email);
        expect(res.body.user.role).toBe("customer");
        expect(res.body.user.password).toBeUndefined();
    });

    it("returns 409 when the email is already registered", async () => {
        const res = await request(app)
            .post("/api/v1/auth/register")
            .send({ name: "Test", lastName: "User", email, password });

        expect(res.status).toBe(409);
    });

    it("returns 400 with the invalid fields", async () => {
        const res = await request(app)
            .post("/api/v1/auth/register")
            .send({ name: "", lastName: "User", email: "not-an-email", password: "short" });

        expect(res.status).toBe(400);
        const fields = res.body.errors.map((error: { field: string }) => error.field);
        expect(fields).toEqual(expect.arrayContaining(["name", "email", "password"]));
    });

    it("returns 400 with a clear message when the body is not valid JSON", async () => {
        const res = await request(app)
            .post("/api/v1/auth/register")
            .set("Content-Type", "application/json")
            .send("{\"email\": ");

        expect(res.status).toBe(400);
        expect(res.body.message).toBe("The request could not be read. Check the data and try again.");
    });

    it("returns 400 with a clear message when the name is too long", async () => {
        const res = await request(app)
            .post("/api/v1/auth/register")
            .send({ name: "a".repeat(81), lastName: "User", email: `long_${email}`, password });

        expect(res.status).toBe(400);
        expect(res.body.errors).toEqual(
            expect.arrayContaining([{ field: "name", message: "Your name can have up to 80 characters." }]),
        );
    });

    it("returns 400 when the name and last name have numbers or symbols", async () => {
        const res = await request(app)
            .post("/api/v1/auth/register")
            .send({ name: "123", lastName: "@@@", email:  `symbols_${email}`, password});

        expect(res.status).toBe(400);
        expect(res.body.errors).toEqual(
            expect.arrayContaining([
                { field: "name", message: "Your name can only have letters, spaces, apostrophes and hyphens."},
                { field: "lastName", message: "Your last name can only have letters, spaces, apostrophes and hyphens."}
            ]),
        );
    });

    it("accepts names with accents, ñ, apostrophes and hyphens", async () => {
        const res = await request(app)
            .post("/api/v1/auth/register")
            .send({ name: "José Peña", lastName: "O'Connor-Smith", email: "not-an-email", password });

        const fields = res.body.errors.map((error: { field: string }) => error.field);
        expect(fields).not.toContain("name");
        expect(fields).not.toContain("lastName");
    });

});

describe("POST /api/v1/auth/login", () => {
    it("returns a token and the user", async () => {
        const res = await request(app).post("/api/v1/auth/login").send({ email, password });

        expect(res.status).toBe(200);
        expect(res.body.token).toEqual(expect.any(String));
        expect(res.body.user.email).toBe(email);
        expect(res.body.user.password).toBeUndefined();
    });

    it("returns 401 with a wrong password", async () => {
        const res = await request(app).post("/api/v1/auth/login").send({ email, password: "Wrong1234" });

        expect(res.status).toBe(401);
    });

    it("returns 400 when the email is missing", async () => {
        const res = await request(app).post("/api/v1/auth/login").send({ password });

        expect(res.status).toBe(400);
    });
});
