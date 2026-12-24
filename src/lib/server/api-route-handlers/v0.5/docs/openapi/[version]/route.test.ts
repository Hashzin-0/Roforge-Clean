import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
describe("V0.5 OpenAPI", () => {
  it("publica o contrato por namespace", async () => {
    const response = await GET(new NextRequest("http://localhost/api/v0.5/docs/openapi/v2.2"),
      { params: Promise.resolve({ version: "v2.2" }) });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/yaml");
    expect(await response.text()).toContain("/ui/operations");
  });
  it("rejeita versões desconhecidas", async () => {
    const response = await GET(new NextRequest("http://localhost/api/v0.5/docs/openapi/x"),
      { params: Promise.resolve({ version: "x" }) });
    expect(response.status).toBe(404);
  });
});
