import {describe,expect,it} from "vitest";
import {NextRequest} from "next/server";
import {GET} from "./route";
describe("GET /api/v0/directives",()=>{
 it("is publicly accessible without a key",async()=>{
  const response=await GET(new NextRequest("http://localhost/api/v0/directives"));
  expect(response.status).toBe(200);
 });
 it("returns filtered metadata without bearer token",async()=>{
  const response=await GET(new NextRequest("http://localhost/api/v0/directives?scope=geral"));
  expect(response.status).toBe(200);
  const body=await response.json();
  expect(body.data.length).toBeGreaterThan(0);
  expect(body.data.every((entry: { scope: string }) => entry.scope === "geral")).toBe(true);
  expect(body.data[0].authorUrl).toContain("github.com");
  expect(body.data[0]).not.toHaveProperty("content");
 });
 it("rejects unknown or duplicated filters",async()=>{
  for(const suffix of ["?origin=invalid","?q=x&q=y","?other=true"]){
   const response=await GET(new NextRequest("http://localhost/api/v0/directives"+suffix));
   expect(response.status).toBe(400);
  }
 });
});
