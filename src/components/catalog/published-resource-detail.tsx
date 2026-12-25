import type {ComponentProps,ReactNode} from "react";
import Link from "next/link";
import {ArrowLeft} from "lucide-react";
import {SiteHero} from "@/components/site-hero";
import {CatalogInfoPanel} from "./catalog-info-panel";
import {CatalogNav} from "./catalog-nav";

type Props={
 area:ComponentProps<typeof CatalogNav>["active"];
 back:{href:string;label:string;category:string};
 eyebrow:ReactNode;
 title:string;
 description:string;
 info:ComponentProps<typeof CatalogInfoPanel>["entries"];
 note?:ReactNode;
 tags?:ReactNode;
 availability?:ReactNode;
 children?:ReactNode;
};

// The shell is the published Blue Roof Inn detail: keep DOM order and classes
// shared, while files, descriptions and actions stay specific to each resource.
export function PublishedResourceDetail({area,back,eyebrow,title,description,info,note,tags,availability,children}:Props){
 return <main className="site-shell">
  <div className="detail-back"><Link href={back.href} data-cinema-motion="back"><ArrowLeft size={15}/>{back.label}</Link><span>{back.category}</span></div>
  <CatalogNav active={area}/>
  <SiteHero variant="detail" eyebrow={eyebrow} title={title} description={description} aside={<CatalogInfoPanel entries={info} note={note}/>}>
   <div className="detail-tags">{tags}{availability}</div>
  </SiteHero>
  {children}
 </main>;
}
