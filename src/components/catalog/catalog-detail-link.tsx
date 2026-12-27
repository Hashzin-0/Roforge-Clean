import type {ComponentPropsWithoutRef,ReactNode} from "react";
import {Download,ExternalLink,Github} from "lucide-react";
import {BeveledTabStroke} from "./beveled-tab-stroke";

type Props=Omit<ComponentPropsWithoutRef<"a">,"className"|"children">&{
 variant?:"source"|"download";
 children:ReactNode;
};

function isGithub(href?:string){
 if(!href)return false;
 try{const {hostname,protocol}=new URL(href);return protocol==="https:"&&(hostname==="github.com"||hostname==="www.github.com");}
 catch{return false;}
}

/** Non-Skill actions use the same CTA family without inventing a ZIP/MD switch. */
export function CatalogDetailLink({variant="source",children,...link}:Props){
 if(variant==="download")return <span className="skill-format skill-format--single">
  <a {...link}><Download size={17} aria-hidden="true"/><span>{children}</span><BeveledTabStroke outer/></a>
 </span>;
 const external=link.target==="_blank", github=isGithub(link.href);
 return <a {...link} className="skill-git-link catalog-detail-source">
  {github?<Github size={16} aria-hidden="true"/>:external?<ExternalLink size={16} aria-hidden="true"/>:null}
  <span>{children}</span><BeveledTabStroke cut={8}/>
 </a>;
}
