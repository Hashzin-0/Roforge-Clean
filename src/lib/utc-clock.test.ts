import {describe,expect,it,vi} from "vitest";
import {createUtcClock,nextLocalNewYear,zonedCalendar,zonedNewYearMidnight} from "./utc-clock";
import {GET} from "./server/api-route-handlers/v1/clock/route";

describe("local midnight on a synchronized UTC clock",()=>{
 it("uses each IANA zone, including quarter-hour offsets and year boundaries",()=>{
  expect(zonedNewYearMidnight(2027,"America/New_York")).toBe(Date.parse("2027-01-01T05:00:00Z"));
  expect(zonedNewYearMidnight(2027,"Asia/Kathmandu")).toBe(Date.parse("2026-12-31T18:15:00Z"));
  expect(zonedNewYearMidnight(2027,"Pacific/Kiritimati")).toBe(Date.parse("2026-12-31T10:00:00Z"));
  expect(zonedNewYearMidnight(2027,"America/Sao_Paulo")).toBe(Date.parse("2027-01-01T03:00:00Z"));
  const t=Date.parse("2026-12-31T22:00:00Z");
  expect(nextLocalNewYear(t,"Asia/Kathmandu")).toBe(Date.parse("2026-12-31T18:15:00Z"));
  expect(nextLocalNewYear(t,"America/New_York")).toBe(Date.parse("2027-01-01T05:00:00Z"));
  expect(zonedCalendar(Date.parse("2027-01-01T03:00:00Z"),"America/Sao_Paulo").hour).toBe(0);
 });
 it("stays on the same celebration throughout January 1 in that zone",()=>{
  expect(nextLocalNewYear(Date.parse("2027-01-02T02:30:00Z"),"America/Sao_Paulo")).toBe(Date.parse("2027-01-01T03:00:00Z"));
  expect(nextLocalNewYear(Date.parse("2027-01-02T03:01:00Z"),"America/Sao_Paulo")).toBe(Date.parse("2028-01-01T03:00:00Z"));
 });
 it("returns uncached UTC milliseconds without user data",async()=>{
  const r=GET(),data=await r.json();
  expect(r.headers.get("cache-control")).toContain("no-store");
  expect(r.headers.get("vercel-cdn-cache-control")).toBe("no-store");
  expect(data.sentAtMs).toBeGreaterThanOrEqual(data.receivedAtMs);
 });
 it("corrects a wrong device clock and remains monotonic after wall-clock changes",async()=>{
  let mono=0,wall=1900000000000;
  const fetcher=vi.fn(async()=>{mono+=20;return {ok:true,json:async()=>({receivedAtMs:1800000000000,sentAtMs:1800000000001})} as Response;});
  const c=createUtcClock({monotonic:()=>mono,wall:()=>wall,fetcher:fetcher as typeof fetch});
  expect(await c.sync()).toBe(true);expect(c.synced()).toBe(true);expect(fetcher).toHaveBeenCalledTimes(3);
  const before=c.now();wall+=900000;mono+=1000;
  expect(c.now()-before).toBe(1000);expect(c.revision()).toBe(1);c.dispose();
 });
 it("keeps the device fallback when the server is unreachable",async()=>{
  const c=createUtcClock({monotonic:()=>0,wall:()=>12345,fetcher:vi.fn(async()=>{throw Error("offline");}) as typeof fetch});
  expect(await c.sync()).toBe(false);expect(c.synced()).toBe(false);expect(c.now()).toBe(12345);c.dispose();
 });
});
