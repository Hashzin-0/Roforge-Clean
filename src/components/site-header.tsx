"use client";
import Link from "next/link";
import Image from "next/image";
import {usePathname} from "next/navigation";
import {HeaderContour} from "@/components/header-contour";
import {HeaderClockDock,type ClockPreviewProps} from "@/components/header-clock-dock";
import {SeasonalBrand} from "@/components/seasonal/seasonal-brand";
import {CommunityNotificationBell} from "@/components/community/community-social-ui";
import {GoogleAuthControl} from "@/components/auth/google-auth-control";
import {Blocks,BookOpen,Home,ChevronDown,Cuboid,Gamepad2} from "lucide-react";
const navigation=[{href:"/",title:"Início",Icon:Home},{href:"/catalogo",title:"Catálogo",Icon:BookOpen},{href:"/engines?tab=interfaces",title:"Engines",Icon:Blocks}] as const;
export type HeaderVariant="home"|"catalog"|"profile"|"admin"|"standard";
export function SiteHeader({variant="standard",voiceDock=true,clockPreview}:{variant?:HeaderVariant;voiceDock?:boolean;clockPreview?:ClockPreviewProps}){
 const pathname=usePathname()??"/";
 const active=pathname.startsWith("/catalogo")?"/catalogo":pathname==="/engines"?"/engines?tab=interfaces":"/";
 // Catalog details use the same visible controls as the catalog, while the
 // layout wrapper keeps the normal header height instead of overlaying content.
 const catalogDetail=variant==="standard"&&pathname.startsWith("/catalogo/");
 const reference=variant!=="standard"||catalogDetail;
 return <header className={`site-header rf-site-header ${reference?"rf-site-header-reference":"rf-site-header-standard"}${voiceDock?" rf-header-houses-voice":""}`} data-header-variant={variant}>
  <HeaderContour/>
  {reference?<>
   <SeasonalBrand><Link href="/" className="rf-site-reference-brand" aria-label="Roforge — início">ROFORGE</Link></SeasonalBrand>
   <nav className="rf-site-reference-nav" aria-label="Navegação principal">
    {variant==="home"&&<Link href="/#estudio" className="rf-site-reference-editor">Editor ao vivo</Link>}
    <Link href="/catalogo" aria-current={active==="/catalogo"?"page":undefined}>Catálogo</Link>
    <Link href="/engines?tab=interfaces">Engines</Link>
    <GoogleAuthControl/>
   </nav>
  </>:<>
  <SeasonalBrand><Link href="/" className="site-brand" aria-label="Roforge — início"><span className="site-brand-mark"><Image src="/icon.svg" alt="" width={25} height={25} unoptimized/></span><strong>ROFORGE</strong></Link></SeasonalBrand>
  <nav className="site-nav" aria-label="Navegação principal">{navigation.map(({href,title,Icon})=>href.startsWith("/engines")?<div key={href} className="site-nav-editor"><Link href={href} className={active===href?"active":""} aria-current={active===href?"page":undefined} title={title}><Icon size={16}/><span>{title}</span></Link><details className="site-editor-modes"><summary aria-label="Modos da Engine" title="Modos da Engine"><ChevronDown size={15}/></summary><div className="site-editor-modes-popover"><Link href="/engines?tab=interfaces"><Blocks size={16}/>Interfaces 2D / 3D</Link><Link href="/engines?tab=editor"><Gamepad2 size={16}/>Editor de jogos</Link><Link href="/engines?tab=geracao"><Cuboid size={16}/>Geração 3D</Link><Link href="/engines?tab=halftone">Halftone</Link></div></details></div>:<Link href={href} key={href} className={active===href?"active":""} aria-current={active===href?"page":undefined} title={title}><Icon size={16}/><span>{title}</span></Link>)}</nav>
  <div className="site-header-actions"><CommunityNotificationBell/><GoogleAuthControl/></div>
  </>}
  <HeaderClockDock {...clockPreview}/>
 </header>;
}
