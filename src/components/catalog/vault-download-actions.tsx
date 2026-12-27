"use client";
import {CatalogDetailLink} from "./catalog-detail-link";
import {useState} from "react";
import {Download,FolderDown} from "lucide-react";
import type {VaultArchivePart} from "@/lib/vault-files";
import type {VaultFileInfo} from "./vault-file-browser";

function formatBytes(bytes:number){
 if(bytes<1_000_000)return `${Math.max(1,Math.round(bytes/1024))} KB`;
 return `${(bytes/1_000_000).toFixed(1)} MB`;
}

export function VaultDownloadActions({slug,parts,individualFiles}:{slug:string;parts:VaultArchivePart[];individualFiles:VaultFileInfo[]}){
 const [partNumber,setPartNumber]=useState(parts[0]?.number??1);
 if(!parts.length&&!individualFiles.length)return <p>Não há arquivos disponíveis para download neste vault.</p>;
 const part=parts.find(item=>item.number===partNumber)??parts[0];
 const archiveUrl=`/api/v3/vaults/${encodeURIComponent(slug)}/archive?part=${part?.number??1}`;
 return <div className="vault-download-actions">
  {part&&<div className="vault-download-picker">
   <label htmlFor={`vault-part-${slug}`}>Pacote ZIP</label>
   <select id={`vault-part-${slug}`} value={part.number} onChange={event=>setPartNumber(Number(event.target.value))}>
    {parts.map(item=><option key={item.number} value={item.number}>Parte {item.number} de {parts.length} · {item.fileCount} arquivos · {formatBytes(item.size)}{item.integrated?" · cofres integrados":""}</option>)}
   </select>
   <CatalogDetailLink href={archiveUrl} variant="download">Baixar parte ZIP</CatalogDetailLink>
   <p>{parts.reduce((sum,item)=>sum+item.fileCount,0).toLocaleString("pt-BR")} arquivos distribuídos em {parts.length} partes. Extraia todas no mesmo diretório para recompor a estrutura.</p>
  </div>}
  <details className="vault-import-guide">
   <summary><FolderDown size={15}/>Abrir em uma IDE ou no Obsidian</summary>
   <p>Baixe todas as partes ZIP e extraia-as no mesmo local. A pasta <code>{slug}</code> contém a estrutura preservada: abra-a como pasta de projeto na sua IDE ou como vault no Obsidian.</p>
   {slug==="doom"&&<p>As partes do Doom incluem as notas completas das coleções integradas, com autoria e licença. Depois de extrair todas, elas ficam em <code>24 Catalogo/Cofres integrados</code> e podem ser abertas sem internet.</p>}
   <p>Para um item isolado, use o download direto na página do arquivo. Binários grandes são servidos pelo repositório para evitar limites de resposta do site.</p>
  </details>
  {individualFiles.length>0&&<details className="vault-direct-downloads">
   <summary>{individualFiles.length} arquivos grandes para download individual</summary>
   <ul>{individualFiles.map(file=><li key={file.path}><a href={`/api/v3/vaults/${encodeURIComponent(slug)}/file?path=${encodeURIComponent(file.path)}&download=1`}><Download size={14}/>{file.path}<small>{formatBytes(file.size)}</small></a></li>)}</ul>
  </details>}
 </div>;
}
