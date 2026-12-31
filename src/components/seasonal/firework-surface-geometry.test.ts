import {afterEach,describe,expect,it,vi} from "vitest";
import {clipShape,elementSurface,hasPaint,surfacePaint,paintBranchOpacity} from "./firework-surface-geometry";

class PathRecorder{
 commands:unknown[][]=[];
 constructor(d?:string){if(d)this.commands.push(["svg",d]);}
 moveTo(...args:number[]){this.commands.push(["move",...args]);}
 lineTo(...args:number[]){this.commands.push(["line",...args]);}
 quadraticCurveTo(...args:number[]){this.commands.push(["curve",...args]);}
 closePath(){this.commands.push(["close"]);}
 addPath(path:PathRecorder,matrix:unknown){this.commands.push(["add",path.commands,matrix]);}
}
const style=(extra:Partial<CSSStyleDeclaration>={})=>({
 backgroundColor:"rgba(0, 0, 0, 0)",backgroundImage:"none",backgroundClip:"border-box",
 borderTopWidth:"0px",borderRightWidth:"0px",borderBottomWidth:"0px",borderLeftWidth:"0px",
 ...extra,
}) as CSSStyleDeclaration;
afterEach(()=>vi.unstubAllGlobals());
describe("firework geometry masks",()=>{
 it("never treats transparent text boxes or gradient glyphs as surfaces",()=>{
  expect(surfacePaint(style())).toEqual({fill:false,border:false});
  expect(surfacePaint(style({backgroundImage:"linear-gradient(red, blue)",backgroundClip:"text"}))).toEqual({fill:false,border:false});
  expect(surfacePaint(style({backgroundColor:"rgb(10, 20, 30)"}))).toEqual({fill:true,border:false});
  expect(surfacePaint(style({borderTopWidth:"1px",borderTopStyle:"solid",borderTopColor:"rgba(2, 3, 4, 0)"}))).toEqual({fill:false,border:false});
  expect(hasPaint("rgba(20,30,40,.5)")).toBe(true);
 });
 it("keeps authored SVG commands and concave CSS notch coordinates",()=>{
  vi.stubGlobal("Path2D",PathRecorder);
  const d="M0 0 H100 V60 H75 V100 H0 Z";
  expect((clipShape(`path("${d}")`,100,100) as unknown as PathRecorder).commands).toEqual([["svg",d]]);
  const polygon=clipShape("polygon(0 0,100% 0,100% 60%,calc(100% - 25px) 60%,75% 100%,0 100%)",100,100) as unknown as PathRecorder;
  expect(polygon.commands).toContainEqual(["line",75,60]);
  expect(polygon.commands).toContainEqual(["line",100,60]);
 });
 it("uses the real showcase contour and its current screen matrix, never a clip definition or flare",()=>{
  vi.stubGlobal("Path2D",PathRecorder);
  const matrix={a:.9,b:.2,c:-.1,d:1.1,e:170,f:90};
  const d="M0 0 H100 V60 H75 V100 H0 Z";
  const querySelector=vi.fn((selector:string)=>selector.includes(".rf-showcase-card-contour")?{
   getScreenCTM:()=>matrix,getAttribute:()=>d,
  }:null);
  const actual=elementSurface({querySelector} as unknown as Element,{} as DOMRect,style());
  expect(querySelector).toHaveBeenCalledTimes(1);
  expect(actual).toMatchObject({fill:true,border:true});
  expect((actual!.path as unknown as PathRecorder).commands).toEqual([["add",[["svg",d]],matrix]]);
 });
});

describe("paint visibility for independent lighting canvas",()=>{
 const node=(tagName:string,attrs:string[]=[],parentElement:Element|null=null)=>({
  tagName,parentElement,hasAttribute:(name:string)=>attrs.includes(name),
 }) as unknown as Element;
 it("never lights descendants of a closed profile details, but allows its summary",()=>{
  const details=node("DETAILS"),summary=node("SUMMARY",[],details),popover=node("DIV",[],details);
  expect(paintBranchOpacity(summary,style({opacity:"1"}),1)).toBe(1);
  expect(paintBranchOpacity(popover,style({opacity:"1"}),1)).toBe(0);
  const open=node("DETAILS",["open"]);
  expect(paintBranchOpacity(node("DIV",[],open),style({opacity:"1"}),1)).toBe(1);
 });
 it("multiplies ancestor opacity and suppresses hidden dialogs and subtrees",()=>{
  const hidden=paintBranchOpacity(node("DIV"),style({opacity:"0"}),1);
  expect(paintBranchOpacity(node("BUTTON"),style({opacity:"1"}),hidden)).toBe(0);
  expect(paintBranchOpacity(node("DIV"),style({opacity:".5"}),.4)).toBeCloseTo(.2);
  expect(paintBranchOpacity(node("DIALOG"),style({opacity:"1"}),1)).toBe(0);
  expect(paintBranchOpacity(node("DIALOG",["open"]),style({opacity:"1"}),1)).toBe(1);
  expect(paintBranchOpacity(node("DIV",["hidden"]),style({opacity:"1"}),1)).toBe(0);
  expect(paintBranchOpacity(node("DIV"),style({opacity:"1",visibility:"hidden"}),1)).toBe(0);
 });
});
