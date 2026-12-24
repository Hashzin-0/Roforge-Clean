import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {GET as system} from "@/lib/server/api-route-handlers/v0/route";
import {GET as users} from "@/lib/server/api-route-handlers/v1/route";
import {GET as assets} from "@/lib/server/api-route-handlers/v3.5/assets/route";
import {NextRequest} from "next/server";
import {GET as editor2d} from "@/lib/server/api-route-handlers/v2/route";
import {GET as editor3d} from "@/lib/server/api-route-handlers/v2.2/route";
import {GET as gameEditor} from "@/lib/server/api-route-handlers/v2.5/route";
import {GET as generate3d} from "@/lib/server/api-route-handlers/v2.7/route";
import {POST as gameExecution} from "@/lib/server/api-route-handlers/v2.5/game-editor/route";
import {POST as modelExecution} from "@/lib/server/api-route-handlers/v2.7/generate-3d/route";

describe("API domains and migration",()=>{
 it("separates system from user root",async()=>{
  expect((await (await system()).json()).data.domain).toBe("system");
  expect((await (await users()).json()).data.domain).toBe("users");
 });
 it("has official V0, V0.5, V1, V3.5 OpenAPI contracts",()=>{
  const root=process.cwd();
  const v0=readFileSync(join(root,"docs/api/v0.yaml"),"utf8");
  const v1=readFileSync(join(root,"docs/api/v1.yaml"),"utf8");
  expect(v0).toContain("  /capabilities/audit:");
  expect(v1).toContain("  /community/profiles/me:");
  expect(v1).not.toContain("  /config:");
  expect(readFileSync(join(root,"docs/api/v0.5.yaml"),"utf8")).toContain("  - url: /api/v0.5");
  expect(readFileSync(join(root,"docs/api/v3.5.yaml"),"utf8")).toContain("  /assets:");
 });
 it("exposes isolated engine roots and documented prerelease contracts",async()=>{
  expect((await (await editor2d()).json()).data.domain).toBe("editor2d");
  expect((await (await editor3d()).json()).data.domain).toBe("editor3d");
  const game=(await (await gameEditor()).json()).data;
  const gen=(await (await generate3d()).json()).data;
  expect(game.availability).toBe("development");
  expect(gen.availability).toBe("soon");
  expect(game.executable).toBe(false);
  expect(gen.executable).toBe(false);
  expect((await gameExecution()).status).toBe(501);
  expect((await modelExecution()).status).toBe(501);
  const root=process.cwd();
  const v22=readFileSync(join(root,"docs/api/v2.2.yaml"),"utf8");
  const v25=readFileSync(join(root,"docs/api/v2.5.yaml"),"utf8");
  const v27=readFileSync(join(root,"docs/api/v2.7.yaml"),"utf8");
  expect(v22).toContain("- url: /api/v2.2");
  expect(v22).toContain("/ui/operations:");
  expect(v25).toContain("- url: /api/v2.5");
  expect(v25).not.toContain("/ui/operations:");
  expect(v27).toContain("- url: /api/v2.7");
  expect(v27).toContain("/generate-3d:");
 });
 it("makes V3.5 asset route executable with existing validation",async()=>{
  const res=await assets(new NextRequest("http://localhost/api/v3.5/assets?category=unknown"));
  expect(res.status).toBe(400);
 });
});