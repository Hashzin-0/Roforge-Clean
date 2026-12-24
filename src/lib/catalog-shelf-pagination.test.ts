import {describe,expect,it} from "vitest";
import {CATALOG_SHELF_PAGE_SIZE,sliceCatalogShelf,type ShelfPage,type ShelfPreview} from "./catalog-shelf-pagination";

describe("paginação dos carrosséis",()=>{
  const records=Array.from({length:37},(_,i)=>i);
  const project=(id:number)=>({href:"/item/"+id,title:String(id)});
  it("limita o lote inicial e preserva o total",()=>{
    const page=sliceCatalogShelf(records,0,project);
    expect(page.items).toHaveLength(CATALOG_SHELF_PAGE_SIZE);
    expect(page.total).toBe(37);
    expect(page.nextOffset).toBe(CATALOG_SHELF_PAGE_SIZE);
  });
  it("permite recuperar todos os itens na ordem original",()=>{
    const items:ShelfPreview[]=[];
    let offset:number|null=0;
    while(offset!==null){
      const page:ShelfPage=sliceCatalogShelf(records,offset,project);
      items.push(...page.items);
      offset=page.nextOffset;
    }
    expect(items).toEqual(records.map(project));
  });
  it("trata catálogos vazios e rejeita offsets inválidos",()=>{
    expect(sliceCatalogShelf([],0,project)).toEqual({items:[],total:0,nextOffset:null});
    for(const offset of [-1,0.5,NaN,38]) expect(()=>sliceCatalogShelf(records,offset,project)).toThrow(RangeError);
  });
});
