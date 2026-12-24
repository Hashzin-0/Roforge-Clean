import {describe,expect,it} from "vitest";
import {readFileSync,existsSync} from "node:fs";
import {join} from "node:path";
import {parseDocument} from "yaml";

const versions=["v0","v0.5","v1","v2","v2.2","v2.5","v2.7","v3","v3.5"];
describe("Canonical OpenAPI contracts",()=>{
 it("publishes exactly the nine official namespace documents",()=>{
  for(const version of versions){
   const file=join(process.cwd(),"docs/api",version+".yaml");
   expect(existsSync(file)).toBe(true);
   const document=parseDocument(readFileSync(file,"utf8"));
   expect(document.errors).toEqual([]);
   expect(document.toJS()).toMatchObject({openapi:"3.1.0",servers:[{url:"/api/"+version}]});
  }
  expect(existsSync(join(process.cwd(),"docs/api/v1.5.yaml"))).toBe(false);
 });
 it("preserves public UI and capability schemas in the canonical documents",()=>{
  const docs=parseDocument(readFileSync("docs/api/v0.5.yaml","utf8")).toJS();
  const system=parseDocument(readFileSync("docs/api/v0.yaml","utf8")).toJS();
  expect(docs.components.schemas.UiDocument).toBeTruthy();
  expect(system.components.schemas.AuditRequest).toBeTruthy();
  expect(system.components.schemas.InstallRequest).toBeTruthy();
 });
 it("removes retired capability endpoints from the catalog specification",()=>{
  const catalog=parseDocument(readFileSync("docs/api/v3.yaml","utf8")).toJS();
  expect(Object.keys(catalog.paths).some(path=>path.startsWith("/capabilities/"))).toBe(false);
 });
});
