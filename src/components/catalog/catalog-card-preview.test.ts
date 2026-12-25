import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe,expect,it} from "vitest";
import {CatalogCardPreview} from "./catalog-card-preview";
describe("CatalogCardPreview",()=>{
 it("shows author and unique tags over the preview with an accessible resource link",()=>{
  const html=renderToStaticMarkup(createElement(CatalogCardPreview,{
   href:"/catalogo/skill/ui",presentation:{author:"Ana Silva",authorUrl:"/perfil/ana",tags:["UI","3D","UI"]}
  }));
  expect(html).toContain('href="/perfil/ana"');
  expect(html).toContain('aria-label="Perfil de Ana Silva"');
  expect(html).toContain('href="/catalogo/skill/ui"');
  expect(html.match(/>UI</g)).toHaveLength(1);
  expect(html).toContain(">3D<");
 });
 it("reserves artwork and avatar skeletons without exposing offscreen image URLs",()=>{
  const html=renderToStaticMarkup(createElement(CatalogCardPreview,{
   presentation:{author:"Ana Silva",avatarUrl:"https://example.org/avatar.png",previewUrl:"/catalog-art/demo.png"}
  }));
  expect(html).toContain('data-state="waiting" data-kind="artwork"');
  expect(html).toContain('data-state="waiting" data-kind="avatar"');
  expect(html.match(/rf-lazy-art-skeleton/g)).toHaveLength(2);
  expect(html).not.toContain("<img");
  expect(html).not.toContain("demo.png");
  expect(html).not.toContain("avatar.png");
 });
 it("keeps a category illustration when artwork is unavailable",()=>{
  const html=renderToStaticMarkup(createElement(CatalogCardPreview,{href:"/catalogo/vault/teste",presentation:{}}));
  expect(html).toContain("rf-preview-geometry");
  expect(html).not.toContain("rf-preview-author");
 });
});
