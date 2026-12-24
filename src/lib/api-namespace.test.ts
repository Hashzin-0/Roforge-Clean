import { describe,expect,it } from "vitest";
import { NextRequest } from "next/server";
import { GET as system } from "@/lib/server/api-route-handlers/v0/route";
import { GET as config } from "@/lib/server/api-route-handlers/v0/config/route";
import { GET as users } from "@/lib/server/api-route-handlers/v1/route";
import { docsHome,docsOpenapiIndex } from "@/lib/server/documentation-api";

describe("Roforge API domains",()=>{
 it("publishes system at V0 and users at V1", async()=>{
  const a=(await system()).json(),b=(await users()).json(),c=(await config()).json();
  expect((await a).data.domain).toBe("system");
  expect((await b).data.domain).toBe("users");
  expect((await c).data.capabilities.assets).toBe("/api/v3.5");
 });
 it("lists official namespace contracts and V0.5 documentation",async()=>{
  const request=new NextRequest("http://localhost/api/v0.5/docs");
  const a=(await docsHome(request).json()).data;
  const b=(await docsOpenapiIndex(request).json()).data;
  expect(a.namespaces.map((n:{version:string})=>n.version)).toEqual(["v0","v0.5","v1","v2","v2.2","v2.5","v2.7","v3","v3.5"]);
  expect(b.versions).toContain("v3.5");
  expect(b.base).toBe("/api/v0.5/docs/openapi/{version}");
 });
});
