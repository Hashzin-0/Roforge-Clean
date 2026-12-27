import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {describe,expect,it,vi} from "vitest";
import {CatalogRevealSlot} from "./catalog-reveal-slot";

describe("catalog viewport slots",()=>{
 it("reserves only a shell on the server, without rendering card art or controls",()=>{
  const card=vi.fn(()=>createElement("article",null,
   createElement("img",{src:"/example.png",alt:"Card"}),createElement("button",null,"Hype")
  ));
  const html=renderToStaticMarkup(createElement(CatalogRevealSlot,{render:card}));
  expect(card).not.toHaveBeenCalled();
  expect(html).toContain('class="rf-showcase-slot"');
  expect(html).not.toMatch(/<article|<img|<button|data-revealed/);
 });
});
