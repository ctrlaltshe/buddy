import { describe, it, expect } from "vitest";

describe("GET /api/health", () => {
  it("returns JSON with ok and either message or error", async () => {
    const { GET } = await import("./route");
    const res = await GET(new Request("http://localhost/api/health"));
    const body = await res.json();
    expect(body).toHaveProperty("ok");
    expect(typeof body.ok).toBe("boolean");
    if (body.ok) {
      expect(body.message).toBeDefined();
      expect(res.status).toBe(200);
    } else {
      expect(body.error).toBeDefined();
      expect(res.status).toBe(503);
    }
  });
});
