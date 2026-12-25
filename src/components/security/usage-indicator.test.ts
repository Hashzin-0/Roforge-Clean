import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe,expect,it} from "vitest";
import {UsageIndicator} from "./usage-indicator";

describe("Usage indicator stable first paint",()=>{
 it("includes the downloads slot before any request resolves",()=>{
  const html=renderToStaticMarkup(createElement(UsageIndicator,{resourceKey:"catalog:asset:blue-roof-inn",compact:true}));
  expect(html).toContain("community-usage-indicator");
  expect(html).toContain("Downloads hoje: contagem indisponível");
  expect(html).toContain("—");
 });
 it("distinguishes usage from downloads and omits invalid keys",()=>{
  expect(renderToStaticMarkup(createElement(UsageIndicator,{resourceKey:"catalog:skill:ui-design"}))).toContain("Utilizando agora");
  expect(renderToStaticMarkup(createElement(UsageIndicator,{resourceKey:"/unknown"}))).toBe("");
 });
});
