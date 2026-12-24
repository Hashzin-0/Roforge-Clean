import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET, HEAD, OPTIONS } from "./route";

const ctx = (path: string[]) => ({ params: Promise.resolve({ path }) });
const request = (path: string, method = "GET") =>
  new NextRequest("https://example.test/api/" + path, { method });

describe("canonical serverless API dispatcher", () => {
  it("routes static system endpoints without changing their contract", async () => {
    const response = await GET(request("v0"), ctx(["v0"]));
    expect(response.status).toBe(200);
    expect((await response.json()).data.namespace).toBe("v0");
  });
  it("routes the v0.5 documentation namespace", async () => {
    const response = await GET(request("v0.5/docs"), ctx(["v0.5", "docs"]));
    expect(response.status).toBe(200);
    expect((await response.json()).data.namespaces.map((entry: { version: string }) => entry.version))
      .toContain("v0.5");
  });
  it("extracts dynamic single-segment params for catalog endpoints", async () => {
    const path = ["v3", "jailbreaks", "many-shot-jailbreaking"];
    const response = await GET(request(path.join("/")), ctx(path));
    expect(response.status).toBe(200);
    expect((await response.json()).data.slug).toBe("many-shot-jailbreaking");
  });
  it("matches optional catch-all community paths while preserving methods", async () => {
    const path = ["v1", "community"];
    const response = await OPTIONS(request(path.join("/"), "OPTIONS"), ctx(path));
    expect(response.status).toBe(204);
    expect(response.headers.get("Allow")).toContain("GET");
  });
  it("returns the central 404 for removed legacy namespaces and aliases", async () => {
    for (const path of ["v1.5/docs", "catalog/skill/example/file", "v1/capabilities/install", "v3/capabilities/install", "unknown"]) {
      const parts = path.split("/");
      const response = await GET(request(path), ctx(parts));
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({error:"NOT_FOUND"});
    }
  });
  it("supports OPTIONS and 405 for POST-only conversion endpoints", async () => {
    const path = ["v2", "ui", "convert"];
    const options = await OPTIONS(request(path.join("/"), "OPTIONS"), ctx(path));
    expect(options.status).toBe(204);
    expect(options.headers.get("Allow")).toContain("POST");
    const wrong = await GET(request(path.join("/")), ctx(path));
    expect(wrong.status).toBe(405);
  });
  it("drops the response body for HEAD without changing status or headers", async () => {
    const response = await HEAD(request("v0", "HEAD"), ctx(["v0"]));
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("");
  });
});
