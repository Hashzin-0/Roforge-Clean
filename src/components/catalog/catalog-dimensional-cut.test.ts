import {describe,expect,it} from "vitest";
import {dimensionalFront} from "./catalog-dimensional-cut";

describe("onda do corte dimensional",()=>{
 it.each([{width:320,height:740},{width:1440,height:900}])("parte do corte e só depois cruza o viewport %o",viewport=>{
  const center={x:viewport.width*.8,y:viewport.height*.7};
  const field=dimensionalFront(center,viewport,-Math.PI/5);
  expect(field.front(0).outer).toBe(1);
  expect(field.front(.12).inner).toBeLessThan(1);
  expect(field.front(.45).inner).toBeGreaterThan(50);
  expect(field.front(.65).outer).toBeGreaterThan(field.front(.65).inner);
  expect(field.front(1).inner).toBe(field.reach);
  expect(field.reach).toBeGreaterThan(Math.hypot(center.x,center.y));
  expect(field.clip(.45)).toMatch(/^polygon\(evenodd,/);
  expect(field.clip(.45).split(",")).toHaveLength(84);
  expect(field.clip(.45)).not.toMatch(/NaN|Infinity/);
 });
});
