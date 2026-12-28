import {gzipSync} from "node:zlib";
import {beforeEach,expect,it,vi} from "vitest";
const mocked=vi.hoisted(()=>({readFile:vi.fn()}));
vi.mock("node:fs/promises",()=>({readFile:mocked.readFile}));
import {prepareResourceRelations} from "../catalog-prepared-relations";
import {readPreparedNativeSuggestions} from "./catalog-prepared-relations";

const id="catalog:skill:camera",other="catalog:asset:camera-kit";
beforeEach(()=>{mocked.readFile.mockReset();});
it("lê um índice e só um fragmento, reutilizando a leitura nas próximas consultas",async()=>{
 const {index,buckets}=prepareResourceRelations([
  {key:id,title:"Câmera",description:"Operação",category:"3D",kind:"skill",tags:["câmera"],owner_id:null,url:"/catalogo/skill/camera"},
  {key:other,title:"Kit de câmera",description:"Modelo",category:"3D",kind:"asset",tags:["câmera"],owner_id:null,url:"/catalogo/assets/3d/camera-kit"},
 ]);
 mocked.readFile.mockImplementation(async(path:string)=>{
  const name=path.match(/catalog-relations-(index|[0-9]+)\.json\.gz$/)?.[1];
  return gzipSync(JSON.stringify(name==="index"?index:buckets[Number(name)]));
 });
 const first=await readPreparedNativeSuggestions(id);
 expect(first.map(r=>r.key)).toEqual([other]);
 expect(await readPreparedNativeSuggestions(id)).toEqual(first);
 expect(mocked.readFile).toHaveBeenCalledTimes(2);
 const readCount=mocked.readFile.mock.calls.length;
 expect(await readPreparedNativeSuggestions("community:123")).toEqual([]);
 expect(mocked.readFile).toHaveBeenCalledTimes(readCount);
});
