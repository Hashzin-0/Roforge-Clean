import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe,expect,it} from "vitest";
import {ReferencePreview} from "./reference-preview";

describe("Prévia do catálogo",()=>{
 it("usa a imagem do recurso na janela de preview",()=>{
  const html=renderToStaticMarkup(createElement(ReferencePreview,{
   shape:"hud",accent:"#ff6a1f",big:true,image:"/catalogo/preview.webp"
  }));
  expect(html).toContain("rf-dialog-artwork");
  expect(html).toContain('src="/catalogo/preview.webp"');
  expect(html).toContain("preview-dialog-art");
 });
 it("preserva a ilustração quando a URL de imagem é inválida ou ausente",()=>{
  for(const image of [undefined,"javascript:alert(1)"]){
   const html=renderToStaticMarkup(createElement(ReferencePreview,{shape:"hud",accent:"#ff6a1f",big:true,image}));
   expect(html).toContain("pv t-hud big");
   expect(html).not.toContain("rf-dialog-artwork");
  }
 });
});
