import {describe,expect,it} from "vitest";
import {normalizeVoiceCatalogKind} from "./catalog-search";

describe("Gemini Live catalog search",()=>{
 it.each([["skill","skill"],["skills","skill"],["agent","agent"],["agents","agent"],["mcp","mcp"],["mcps","mcp"],["vaults","vault"],["assets","assets"],["diretrizes","diretriz"],["directives","diretriz"]])("normalizes %s", (input,expected)=>{
  expect(normalizeVoiceCatalogKind(input)).toBe(expected);
 });
 it("rejects unsupported catalog kinds",()=>expect(normalizeVoiceCatalogKind("unknown")).toBeUndefined());
});
