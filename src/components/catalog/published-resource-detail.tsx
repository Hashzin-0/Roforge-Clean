import type {ComponentProps,ReactNode} from "react";
import Link from "next/link";
import {CATALOG_VERIFICATION_LABEL,CATALOG_VERIFICATION_NOTE,OFFICIAL_CATALOG_NOTE,officialCatalogLabel,isVerifiedCatalogResource} from "@/lib/catalog-verification";
import {Award,BadgeCheck} from "lucide-react";
import {ArrowLeft,BookOpen,Box,Braces,Bot,Cable,Flame,Globe,Handshake,Layers,Plug,ScrollText,ShieldAlert,Archive,UserRound} from "lucide-react";
import type {CatalogNav} from "./catalog-nav";
import {SkillDetailActions} from "./skill-detail-controls";
import "../../app/catalogo/skill/[slug]/skill-detail.css";
import "./catalog-detail-scene.css";

const artIcons={skill:BookOpen,agent:Bot,mcp:Cable,api:Braces,plugin:Plug,directive:ScrollText,vault:Archive,assets:Box,jailbreak:ShieldAlert};
type Props={
 area:NonNullable<ComponentProps<typeof CatalogNav>["active"]>;
 back:{href:string;label:string;category:string};
 eyebrow:ReactNode;
 title:string;
 description:string;
 info:Array<{label:string;value:ReactNode}>;
 origin?:"own"|"partner"|"external";
 resourceKey?:string;
 note?:ReactNode;
 tags?:ReactNode;
 availability?:ReactNode;
 download?:ReactNode;
 actions?:ReactNode;
 children?:ReactNode;
};

/** Shared adaptation of the published PR 77 detail scene. */
export function PublishedResourceDetail({area,back,eyebrow,title,description,info,origin,resourceKey,note,tags,availability,download,actions,children}:Props){
 const Art=artIcons[area as keyof typeof artIcons]??Layers;
 const author=info.find(row=>/autor|mantenedor|pesquisador/i.test(row.label));
 const other=info.filter(row=>row!==author&&row.value!==null&&row.value!==undefined&&row.value!=="");
 const officialLabel=officialCatalogLabel({resourceKey,origin});
 const Origin=origin==="own"?Flame:origin==="partner"?Handshake:Globe;
 const originLabel=origin==="own"?"Própria":origin==="partner"?"Parceiro":"Externa";
 return <main className="site-shell skill-detail-page catalog-detail-scene" data-detail-kind={area}>
  <div className="skill-detail-inner">
   <section data-cinema-target="" className="skill-detail-hero" aria-label={"Detalhes de "+title}>
    <div className="skill-hero-backdrop" aria-hidden="true">
     <div className="skill-hero-art">
      <div className="skill-hero-art-window"><div className="skill-art-lines"><i/><i/><i/></div></div>
      <div className="skill-hero-orbit"><div className="skill-hero-orbit-inner"><Art size={56}/></div><i/><i/><i/></div>
     </div>
    </div>
    <div className="skill-hero-copy">
     <span className="sr-only">{eyebrow}</span>
     <div className="skill-byline"><h1>{title}</h1>
      {author&&<span className="skill-creator"><UserRound size={21} aria-hidden="true"/>{author.value}</span>}
     </div>
     <p>{description}</p>
     {isVerifiedCatalogResource({resourceKey})&&<div className="detail-tags"><span className="rf-catalog-verified" title={CATALOG_VERIFICATION_NOTE}><BadgeCheck size={14} aria-hidden="true"/>{CATALOG_VERIFICATION_LABEL}<span className="sr-only">: {CATALOG_VERIFICATION_NOTE}</span></span></div>}
     {tags&&<div className="detail-tags">{tags}</div>}
    </div>
    <div className="skill-visual">
     <Link className="skill-return" data-cinema-motion="back" href={back.href} aria-label={back.label}><ArrowLeft size={16}/>Voltar ao catálogo</Link>
     {officialLabel?<span className="skill-origin" role="img" aria-label={officialLabel} title={OFFICIAL_CATALOG_NOTE}><Award size={18} aria-hidden="true"/></span>:origin&&<span className="skill-origin" role="img" aria-label={"Origem: "+originLabel} title={"Origem: "+originLabel}><Origin size={18}/></span>}
    </div>
    <div className="skill-detail-download">{download}{availability}</div>
    {actions??(resourceKey?<SkillDetailActions slug={title} title={title} resourceKey={resourceKey}/>:null)}
   </section>
   {(other.length>0||note)&&<details className="catalog-detail-metadata">
    <summary>Informações do recurso</summary>
    <dl>{other.map(row=><div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl>
    {note&&<p>{note}</p>}
   </details>}
   {children}
  </div>
 </main>;
}
