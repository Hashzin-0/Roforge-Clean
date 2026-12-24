import {describe,expect,it} from "vitest";
import {createZipArchive} from "./zip-archive";
function centralNames(zip:Buffer):string[]{
 const endOffset=zip.lastIndexOf(Buffer.from([0x50,0x4b,0x05,0x06]));
 expect(endOffset).toBeGreaterThanOrEqual(0);
 const count=zip.readUInt16LE(endOffset+10),centralOffset=zip.readUInt32LE(endOffset+16);
 const names:string[]=[];let offset=centralOffset;
 for(let index=0;index<count;index++){
  expect(zip.readUInt32LE(offset)).toBe(0x02014b50);
  const nameLength=zip.readUInt16LE(offset+28),extraLength=zip.readUInt16LE(offset+30),commentLength=zip.readUInt16LE(offset+32);
  names.push(zip.subarray(offset+46,offset+46+nameLength).toString("utf8"));
  offset+=46+nameLength+extraLength+commentLength;
 }
 return names;
}
describe("createZipArchive",()=>{
 it("gera ZIP válido com caminhos e conteúdo UTF-8",()=>{
  const zip=createZipArchive([{path:"skill/SKILL.md",content:Buffer.from("# Skill","utf8")},{path:"skill/evals/cases.json",content:Buffer.from("[]","utf8")}]);
  expect(zip.readUInt32LE(0)).toBe(0x04034b50);
  expect(centralNames(zip)).toEqual(["skill/SKILL.md","skill/evals/cases.json"]);
  expect(zip.readUInt32LE(zip.length-22)).toBe(0x06054b50);
 });
 it("rejeita caminhos de traversal e duplicados",()=>{
  expect(()=>createZipArchive([{path:"../secrets.txt",content:Buffer.alloc(0)}])).toThrow();
  expect(()=>createZipArchive([{path:"a.txt",content:Buffer.alloc(0)},{path:"a.txt",content:Buffer.alloc(0)}])).toThrow();
 });
 it("rejeita pacotes acima do limite de arquivos",()=>{
  expect(()=>createZipArchive(Array.from({length:251},(_,index)=>({path:index+".txt",content:Buffer.alloc(0)})))).toThrow();
 });
});
