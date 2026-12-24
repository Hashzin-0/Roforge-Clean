import {execFileSync} from "node:child_process";
import {readFile} from "node:fs/promises";
import {inflateRawSync} from "node:zlib";
import {expect,it} from "vitest";

const plugin="roforge-offline-sync";
it("preserva conteúdo, remoções e autorização local do Obsidian",()=>{
 const proof=execFileSync(process.execPath,["--test","--test-reporter=tap","plugins/"+plugin+"/core.node-check.cjs"],{encoding:"utf8",timeout:25_000});
 expect(proof).toMatch(/# fail 0/);
},30_000);

it("distribui apenas a instalação manual, sem configuração ou notas pessoais",async()=>{
 const bytes=await readFile("public/downloads/obsidian/"+plugin+".zip");
 const pack=new Map<string,Buffer>();let offset=0;
 while(bytes.readUInt32LE(offset)===0x04034b50){
  const length=bytes.readUInt16LE(offset+26), extra=bytes.readUInt16LE(offset+28);
  const name=bytes.toString("utf8",offset+30,offset+30+length);
  const start=offset+30+length+extra,end=start+bytes.readUInt32LE(offset+18);
  expect(pack.has(name)).toBe(false);
  pack.set(name,inflateRawSync(bytes.subarray(start,end),{maxOutputLength:150_000}));
  offset=end;
 }
 expect([...pack.keys()].sort()).toEqual(["LEIA-ME.md","LICENSE.txt","main.js","manifest.json"].map(name=>plugin+"/"+name).sort());
 const metadata=JSON.parse(pack.get(plugin+"/manifest.json")!.toString());
 expect(metadata).toMatchObject({id:plugin,isDesktopOnly:true});
 const source=pack.get(plugin+"/main.js")!.toString();
 expect(source).toContain("roforge-sync");
 expect(source).toContain("resource-sync");
 expect(source).toContain("Restaurar versão oficial");
 expect(source).toContain("Manter removida");
});
