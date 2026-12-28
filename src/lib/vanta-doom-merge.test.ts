import {describe,expect,it} from "vitest";
import {assertVaultAuditEntry,auditDoomSnapshot,readVaultAuditIndex,readVaultAuditJson} from "./doom-audit-fixture";

type MergeEntry={sourcePath:string;targetPath:string;size:number;sha256:string;action:"reused"|"added";matchedIn:"doom"|"shinju"|null};
type Ledger={totalSourceFiles:number;importedUniqueFiles:number;reusedExistingFiles:number;files:MergeEntry[]};

describe("Vanta deduplicado no Doom",()=>{
 it("mapeia cada arquivo Vanta a um arquivo preservado e não mantém o wrapper Shinju",()=>auditDoomSnapshot((root,archive)=>{
  const manifest=readVaultAuditJson<Ledger>(root,"ingest/vanta-merge.json");
  expect(manifest.totalSourceFiles).toBe(archive?3285:4);
  expect(manifest.importedUniqueFiles).toBe(archive?5:2);
  expect(manifest.reusedExistingFiles).toBe(archive?3280:2);
  expect(manifest.files).toHaveLength(manifest.totalSourceFiles);
  const paths=readVaultAuditIndex(root);
  expect([...paths.keys()].some(path=>path.startsWith("Shinju/"))).toBe(false);
  for(const entry of manifest.files){
   assertVaultAuditEntry(root,{...entry,path:entry.targetPath},paths);
   if(entry.action==="reused")expect(entry.matchedIn).toMatch(/^(doom|shinju)$/);
  }
  expect(manifest.files.find(file=>file.sourcePath==="00 Start Here/Home.md")?.targetPath).toBe("00 Start Here/Vanta Home.md");
  expect(manifest.files.find(file=>file.sourcePath===".obsidian/workspace.json")?.targetPath).toBe(".obsidian/vanta-v2-5/workspace.json");
 }),180000);
});
