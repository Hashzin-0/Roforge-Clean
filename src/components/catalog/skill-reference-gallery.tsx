import type {CuratedSkillReference,SkillShowcaseResult} from "@/lib/skill-curation";
import {ExternalLink,Images,Video} from "lucide-react";

export function SkillReferenceGallery({references,results}:{references:CuratedSkillReference[];results:SkillShowcaseResult[]}){
 const groups=[{title:"Referências Roblox",items:references.filter(ref=>ref.id.startsWith("R"))},{title:"Inspiração complementar",items:references.filter(ref=>ref.id.startsWith("V"))}];
 if(!references.length&&!results.length)return null;
 return <>
 {references.length>0&&<section className="skill-curation-section" aria-label="Referências">
 {groups.map(group=>group.items.length>0?<div className="skill-curation-group" key={group.title}><h3>{group.title}</h3><div className="skill-curation-grid">{group.items.map(ref=><article className="skill-curation-card" key={ref.id}><div className="skill-curation-meta"><span>{ref.id}</span><span>{ref.mediaType==="video"?<><Video size={13}/> Vídeo</>:ref.mediaType==="concept"?"Conceito":<><Images size={13}/> {ref.mediaType==="portfolio"?"Portfólio":ref.mediaType==="documentation"?"Guia":"Imagem"}</>}</span></div><h4>{ref.title}</h4><p className="skill-curation-author">Por {ref.author}</p><p>{ref.studyFocus}</p>{ref.sourceUrl?<a href={ref.sourceUrl} target="_blank" rel="noopener noreferrer">{ref.mediaType==="portfolio"?"Portfólio":"Abrir fonte"} <ExternalLink size={14}/></a>:<span className="skill-curation-pending">Link não confirmado</span>}</article>)}</div></div>:null)}
 </section>}
 {results.length>0&&<section className="skill-curation-section" aria-label="Resultados">{results.length?<div className="skill-curation-grid">{results.map(result=><article key={result.id} className="skill-curation-card"><h4>{result.title}</h4><p>Skill {result.skillVersion} · {result.createdAt}</p><a href={result.sourceUrl} target="_blank" rel="noopener noreferrer">Ver publicação <ExternalLink size={14}/></a></article>)}</div>:<div className="skill-curation-empty"><strong>Nenhum resultado publicado</strong></div>}</section>}
 </>;
}
