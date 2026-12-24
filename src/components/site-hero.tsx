import type {ReactNode} from "react";
import {Code2} from "lucide-react";

/** Shared page and detail hero. */
type SiteHeroProps = {
  eyebrow: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  aside?: ReactNode;
  variant?: "page" | "detail" | "catalog" | "resource";
};

export function SiteHero({eyebrow,title,description,children,aside,variant="page"}:SiteHeroProps) {
 return <section className={`site-hero site-hero--${variant}`} data-cinema-target={variant==="detail"?"":undefined}>
  {variant==="detail"&&<div className="catalog-detail-art" aria-hidden="true"><span><Code2 size={42}/></span><i/><i/></div>}
  <div className="site-hero-main">
   <span className="eyebrow">{eyebrow}</span>
   <h1>{title}</h1>
   {description != null && <p>{description}</p>}
   {children}
  </div>
  {aside}
 </section>;
}
