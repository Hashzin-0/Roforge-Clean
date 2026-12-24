import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe,expect,it} from "vitest";
import {MarkdownContent} from "./markdown-content";
describe("MarkdownContent",()=>{
 it("renderiza listas numeradas como listas ordenadas e interpreta itálico",()=>{
  const html=renderToStaticMarkup(createElement(MarkdownContent,{content:"1. *Primeiro item*\n2. Segundo item\n3. Terceiro item"}));
  expect(html).toContain("<ol");expect(html).toContain("<li><em>Primeiro item</em></li>");expect(html).toContain("<li>Segundo item</li>");expect(html).toContain("<li>Terceiro item</li>");expect(html).not.toContain("1. *Primeiro item*");
 });
 it("preserva o número inicial de listas que não começam em um",()=>{
  const html=renderToStaticMarkup(createElement(MarkdownContent,{content:"4. Quarto\n5. Quinto"}));expect(html).toContain('start="4"');
 });
});