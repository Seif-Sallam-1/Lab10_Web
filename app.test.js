const request = require("supertest");
const app = require("./app");

describe("API smoke tests", () => {
  test("GET /api/health returns ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ status: "broken" });
  });

  test("GET / returns API info", async () => {
    const res = await request(app).get("/");
    expect(res.statusCode).toBe(200);
    expect(res.body.health).toBe("/api/health");
  });
});
