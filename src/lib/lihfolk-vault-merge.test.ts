import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {describe,expect,it} from "vitest";

type MergeEntry={sourcePath:string;targetPath:string;size:number;sha256:string;action:"reused"|"added";matchedIn:"doom"|"source"|null};

describe("LihFolk Vault V2 integrado no Doom",()=>{
 it("mapeia o snapshot fixado, preserva bytes e não duplica conteúdo existente",()=>{
  const root=join(process.cwd(),"vaults/doom"),manifest=JSON.parse(readFileSync(join(root,"ingest/lihfolk-v2-merge.json"),"utf8")) as {sourceCommit:string;sourceFiles:number;importedUniqueFiles:number;reusedExistingFiles:number;files:MergeEntry[]};
  expect(manifest.sourceCommit).toBe("43ba05dbad93e9ff4e4b06633d10260ca59f0602");
  expect(manifest.sourceFiles).toBe(1436);
  expect(manifest.importedUniqueFiles).toBe(243);
  expect(manifest.reusedExistingFiles).toBe(1193);
  expect(manifest.files).toHaveLength(manifest.sourceFiles);
  const index=JSON.parse(readFileSync(join(root,"index.json"),"utf8")) as {path:string;size:number;kind:string}[];
  const paths=new Map(index.map(file=>[file.path,file]));
  expect(paths.size).toBe(index.length);
  for(const entry of manifest.files){
   const indexed=paths.get(entry.targetPath);
   expect(indexed?.size).toBe(entry.size);
   const bytes=readFileSync(join(root,"content",entry.targetPath));
   expect(bytes.length).toBe(entry.size);
   expect(createHash("sha256").update(bytes).digest("hex")).toBe(entry.sha256);
   if(entry.action==="added")expect(entry.targetPath.startsWith("15 Bibliotecas Locais/LihFolk Vault V2/")).toBe(true);
   else expect(entry.matchedIn).toBe("doom");
  }
 },180000);
});
