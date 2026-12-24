import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {describe,expect,it} from "vitest";

type MergeEntry={sourcePath:string;targetPath:string;size:number;sha256:string;action:"reused"|"added";matchedIn:"doom"|"shinju"|null};

describe("Vanta deduplicado no Doom",()=>{
 it("mapeia cada arquivo Vanta a um arquivo preservado e não mantém o wrapper Shinju",()=>{
  const root=join(process.cwd(),"vaults/doom"),manifest=JSON.parse(readFileSync(join(root,"ingest/vanta-merge.json"),"utf8")) as {totalSourceFiles:number;importedUniqueFiles:number;reusedExistingFiles:number;files:MergeEntry[]};
  expect(manifest.totalSourceFiles).toBe(3285);
  expect(manifest.importedUniqueFiles).toBe(5);
  expect(manifest.reusedExistingFiles).toBe(3280);
  expect(manifest.files).toHaveLength(manifest.totalSourceFiles);
  const index=JSON.parse(readFileSync(join(root,"index.json"),"utf8")) as {path:string;size:number}[];
  const paths=new Map(index.map(file=>[file.path,file.size]));
  expect(paths.size).toBe(index.length);
  expect([...paths.keys()].some(path=>path.startsWith("Shinju/"))).toBe(false);
  for(const entry of manifest.files){
   expect(paths.get(entry.targetPath)).toBe(entry.size);
   const bytes=readFileSync(join(root,"content",entry.targetPath));
   expect(bytes.length).toBe(entry.size);
   expect(createHash("sha256").update(bytes).digest("hex")).toBe(entry.sha256);
   if(entry.action==="reused")expect(entry.matchedIn).toMatch(/^(doom|shinju)$/);
  }
  expect(manifest.files.find(file=>file.sourcePath==="00 Start Here/Home.md")?.targetPath).toBe("00 Start Here/Vanta Home.md");
  expect(manifest.files.find(file=>file.sourcePath===".obsidian/workspace.json")?.targetPath).toBe(".obsidian/vanta-v2-5/workspace.json");
 },180000);
});
