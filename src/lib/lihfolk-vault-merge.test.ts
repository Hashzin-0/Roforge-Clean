import {writeFileSync} from "node:fs";
import {join} from "node:path";
import {describe,expect,it} from "vitest";
import {assertVaultAuditEntry,auditDoomSnapshot,fixtureAddedTarget,fixtureFiles,fixtureSourceCommit,readVaultAuditIndex,readVaultAuditJson,withDoomFixture} from "./doom-audit-fixture";

type MergeEntry={sourcePath:string;targetPath:string;size:number;sha256:string;action:"reused"|"added";matchedIn:"doom"|"source"|null};
type Ledger={sourceCommit:string;sourceFiles:number;importedUniqueFiles:number;reusedExistingFiles:number;files:MergeEntry[]};
const ledgerPath="ingest/lihfolk-v2-merge.json";

describe("LihFolk Vault V2 integrado no Doom",()=>{
 it("mapeia o snapshot fixado, preserva bytes e não duplica conteúdo existente",()=>auditDoomSnapshot((root,archive)=>{
  const manifest=readVaultAuditJson<Ledger>(root,ledgerPath);
  expect(manifest.sourceCommit).toBe(archive?"43ba05dbad93e9ff4e4b06633d10260ca59f0602":fixtureSourceCommit);
  expect(manifest.sourceFiles).toBe(archive?1436:2);
  expect(manifest.importedUniqueFiles).toBe(archive?243:1);
  expect(manifest.reusedExistingFiles).toBe(archive?1193:1);
  expect(manifest.files).toHaveLength(manifest.sourceFiles);
  const paths=readVaultAuditIndex(root);
  for(const entry of manifest.files){
   assertVaultAuditEntry(root,{...entry,path:entry.targetPath},paths);
   if(entry.action==="added")expect(entry.targetPath.startsWith("15 Bibliotecas Locais/LihFolk Vault V2/")).toBe(true);
   else expect(entry.matchedIn).toBe("doom");
  }
 }),180000);

 it("rejeita alteração dos bytes mesmo quando o tamanho e o caminho continuam iguais",()=>withDoomFixture(root=>{
  const entry=readVaultAuditJson<Ledger>(root,ledgerPath).files.find(file=>file.targetPath===fixtureAddedTarget)!;
  writeFileSync(join(root,"content",fixtureAddedTarget),fixtureFiles[fixtureAddedTarget].replace("Synthetic","SyNthetic"));
  expect(()=>assertVaultAuditEntry(root,{...entry,path:entry.targetPath},readVaultAuditIndex(root))).toThrow(/Digest divergente/);
 }));
});
