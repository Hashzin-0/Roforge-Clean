"use client";
import {FloatingField} from "@/components/ui/floating-field";
import {useEffect,useState} from "react";
import Link from "next/link";
import {File,FileImage,FileText,Folder,Search} from "lucide-react";
export type VaultFileInfo={path:string;size:number;kind:"image"|"text"|"other"};
type ResponseData={data:VaultFileInfo[];meta:{total:number;page:number;limit:number;nextPage:number|null}};
export function VaultFileBrowser({slug,downloadable=true}:{slug:string;downloadable?:boolean}){
 const [query,setQuery]=useState(""),[page,setPage]=useState(1),[rows,setRows]=useState<VaultFileInfo[]>([]),[total,setTotal]=useState(0),[nextPage,setNextPage]=useState<number|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{
  const controller=new AbortController();const timeout=setTimeout(async()=>{
   setLoading(true);setError("");
   try{
    const params=new URLSearchParams({page:String(page),limit:"100",...(query.trim()?{q:query.trim().slice(0,80)}:{})});
    const r=await fetch("/api/v3/vaults/"+encodeURIComponent(slug)+"/files?"+params,{cache:"no-store",signal:controller.signal});
    if(!r.ok)throw new Error("Não foi possível consultar os arquivos do Vault.");
    const data=await r.json() as ResponseData;
    setRows(previous=>page===1?data.data:[...previous,...data.data]);setTotal(data.meta.total);setNextPage(data.meta.nextPage);
   }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:"Falha ao carregar os arquivos.");}
   finally{if(!controller.signal.aborted)setLoading(false);}
  },query?230:0);
  return()=>{clearTimeout(timeout);controller.abort();};
 },[slug,page,query]);
 const pathToUrl=(path:string)=>"/catalogo/vault/"+encodeURIComponent(slug)+"/arquivo/"+path.split("/").map(encodeURIComponent).join("/");
 const groups=Object.entries(rows.reduce<Record<string,VaultFileInfo[]>>((obj,file)=>{const name=file.path.includes("/")?file.path.split("/")[0]:"Arquivos da raiz";(obj[name]??=[]).push(file);return obj;},{})).sort((a,b)=>a[0].localeCompare(b[0],"pt-BR"));
 return <section className="vault-browser"><FloatingField label="Buscar arquivos no Vault" shellClassName="catalog-search" leading={<Search size={16}/>} value={query} onChange={e=>{setQuery(e.target.value);setPage(1);setRows([]);}} placeholder="Buscar notas, imagens e arquivos..." aria-label="Buscar arquivos no Vault"/>
 <div role="status" className="vault-browser-summary">{loading?"Consultando índice no servidor…":total+" arquivos encontrados · exibindo "+rows.length}</div>
 {error&&<p role="alert" className="community-error">{error}</p>}
 {groups.map(([group,items],index)=><details className="vault-folder" key={group} open={index===0}><summary><Folder size={16}/><strong>{group}</strong><small>{items.length} nesta página</small></summary><ul>{items.map(file=><li key={file.path}>{downloadable?<Link href={pathToUrl(file.path)}>{file.kind==="image"?<FileImage size={15}/>:file.kind==="text"?<FileText size={15}/>:<File size={15}/>}<span>{file.path.startsWith(group+"/")?file.path.slice(group.length+1):file.path}</span><small>{Math.max(1,Math.round(file.size/1024))} KB</small></Link>:<span className="vault-file-unreleased">{file.path} · {Math.max(1,Math.round(file.size/1024))} KB</span>}</li>)}</ul></details>)}
 {!loading&&!error&&!rows.length&&<p className="vault-browser-empty">Nenhum arquivo encontrado para a busca.</p>}
 {nextPage&&!loading&&<button className="button-secondary" type="button" onClick={()=>setPage(nextPage)}>Mostrar mais arquivos ({Math.max(0,total-rows.length)} restantes)</button>}
 </section>;
}
