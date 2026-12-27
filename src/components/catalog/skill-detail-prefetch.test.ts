import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {expect,it,vi} from "vitest";
vi.mock("./skill-interactions",()=>({attachSkillInteractions:vi.fn()}));
import {SkillDetailTabs} from "./skill-detail-tabs";

it("monta referências antes de abrir a aba sem inicializar Showcase e Roadmap",()=>{
 const tabs=[
  {id:"community",title:"Comunidade",content:createElement("p",null,"COMUNIDADE-MONTADA")},
  {id:"relations",title:"Dependências",prefetch:true,content:createElement("p",null,"REFERENCIAS-MONTADAS")},
  {id:"roadmap",title:"Roadmap",content:createElement("p",null,"ROADMAP-MONTADO")},
  {id:"showcase",title:"Showcase",content:createElement("p",null,"SHOWCASE-MONTADO")},
 ];
 const doc=renderToStaticMarkup(createElement(SkillDetailTabs,{tabs}));
 expect(doc).toContain("COMUNIDADE-MONTADA");
 expect(doc).toMatch(/id="skill-panel-relations"[^>]*hidden[^>]*><p>REFERENCIAS-MONTADAS/);
 expect(doc).not.toContain("SHOWCASE-MONTADO");
 expect(doc).not.toContain("ROADMAP-MONTADO");
});
