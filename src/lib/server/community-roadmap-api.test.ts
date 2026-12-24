import {describe,it,expect} from "vitest";
import {groupRoadmap} from "./community-roadmap-api";
describe("roadmap grouping",()=>{
 it("groups only the four roadmap statuses",()=>{
  const rows=[{status:"planned"},{status:"completed"},{status:"in_progress"}] as Parameters<typeof groupRoadmap>[0];
  const g=groupRoadmap(rows);
  expect(g.planned).toHaveLength(1);
  expect(g.in_progress).toHaveLength(1);
  expect(g.completed).toHaveLength(1);
  expect(g.canceled).toHaveLength(0);
 });
});
