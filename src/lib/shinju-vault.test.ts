import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {describe,expect,it} from "vitest";
type Entry={path:string;size:number;sha256:string};
describe("Shinju no Doom",()=>{
 it("preserva os bytes e os créditos do lote publicado",()=>{
  const root=join(process.cwd(),"vaults/doom");
  const ledger=JSON.parse(readFileSync(join(root,"ingest/shinju.json"),"utf8")) as {files:Entry[]};
  const index=JSON.parse(readFileSync(join(root,"index.json"),"utf8")) as {path:string;size:number}[];
  const entries=new Map(index.map(x=>[x.path,x.size]));
  expect(new Set(ledger.files.map(x=>x.path)).size).toBe(ledger.files.length);
  expect(entries.has("AGENTS.md")).toBe(true);
  expect(entries.has("15 Bibliotecas Locais/fwjelaa Vault/LICENSE.md")).toBe(true);
  expect(entries.has("15 Bibliotecas Locais/LihFolk Asset Pack/LICENSE.txt")).toBe(true);
  expect(ledger.files).toHaveLength(21163);
  for(const file of ledger.files){
   expect(file.path.startsWith("Shinju/")).toBe(false);
   expect(entries.get(file.path)).toBe(file.size);
   expect(createHash("sha256").update(readFileSync(join(root,"content",file.path))).digest("hex")).toBe(file.sha256);
  }
 },180000);
});
