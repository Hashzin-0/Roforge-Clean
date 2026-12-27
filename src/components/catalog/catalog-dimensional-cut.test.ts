import {afterEach,describe,expect,it,vi} from "vitest";
import {dimensionalFront,openDimensionalCut,openDimensionalWave} from "./catalog-dimensional-cut";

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

describe("timing e geometria do efeito",()=>{
 afterEach(()=>vi.unstubAllGlobals());
 it("faz a fratura das tags vazar sobre as bordas sem inverter até a chegada",()=>{
  const appended:FxNode[]=[];
  type FxNode={className:string;dataset:Record<string,string>;style:Record<string,string>;isConnected:boolean;append:(child:FxNode)=>void;setAttribute:()=>void;animate:()=>{onfinish:null;oncancel:null};remove:()=>void};
  const createElement=():FxNode=>{
   const node:FxNode={className:"",dataset:{},style:{},isConnected:false,append:()=>{},setAttribute:()=>{},animate:()=>({onfinish:null,oncancel:null}),remove:()=>{node.isConnected=false;}};
   return node;
  };
  vi.stubGlobal("document",{documentElement:{dataset:{}},createElement,body:{append:(node:FxNode)=>{node.isConnected=true;appended.push(node);}}});
  vi.stubGlobal("window",{innerWidth:390,innerHeight:840});
  vi.stubGlobal("matchMedia",()=>({matches:false}));
  vi.stubGlobal("CSS",{supports:()=>true});
  const chip={animate:()=>{},getBoundingClientRect:()=>({left:16,top:110,right:76,bottom:134,width:60,height:24})} as unknown as HTMLElement;
  openDimensionalCut(chip,"tag");
  expect(appended.map(node=>node.className)).toEqual(["rf-dimensional-fracture"]);
  expect(parseFloat(appended[0].style.width)).toBeGreaterThan(Math.hypot(60,24)+30);
  openDimensionalWave(chip);
  expect(appended.map(node=>node.className)).toEqual(["rf-dimensional-fracture","rf-dimensional-wave"]);
  appended.at(-1)?.remove();
 });
});
