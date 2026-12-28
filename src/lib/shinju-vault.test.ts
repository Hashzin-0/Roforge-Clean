import {describe,expect,it} from "vitest";
import {assertVaultAuditEntry,auditDoomSnapshot,readVaultAuditIndex,readVaultAuditJson} from "./doom-audit-fixture";

type Entry={path:string;size:number;sha256:string};
describe("Shinju no Doom",()=>{
 it("preserva os bytes e os créditos do lote publicado",()=>auditDoomSnapshot((root,archive)=>{
  const ledger=readVaultAuditJson<{files:Entry[]}>(root,"ingest/shinju.json");
  const entries=readVaultAuditIndex(root);
  expect(new Set(ledger.files.map(x=>x.path)).size).toBe(ledger.files.length);
  expect(entries.has("AGENTS.md")).toBe(true);
  expect(entries.has("15 Bibliotecas Locais/fwjelaa Vault/LICENSE.md")).toBe(true);
  expect(entries.has("15 Bibliotecas Locais/LihFolk Asset Pack/LICENSE.txt")).toBe(true);
  expect(ledger.files).toHaveLength(archive?21163:3);
  for(const file of ledger.files){
   expect(file.path.startsWith("Shinju/")).toBe(false);
   assertVaultAuditEntry(root,file,entries);
  }
 }),180000);
});
