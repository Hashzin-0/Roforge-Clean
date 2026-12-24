"use client";
import Link from "next/link";
import Image from "next/image";
import {usePathname} from "next/navigation";
import {CommunityNotificationBell} from "@/components/community/community-social-ui";
import {GoogleAuthControl} from "@/components/auth/google-auth-control";
import {Blocks,BookOpen,Home,ChevronDown,Cuboid,Gamepad2} from "lucide-react";
const navigation=[{href:"/",title:"Início",Icon:Home},{href:"/engines?tab=interfaces",title:"Engine",Icon:Blocks},{href:"/catalogo",title:"Catálogo",Icon:BookOpen}] as const;
export function SiteHeader(){
 const pathname=usePathname()??"/";
 const active=pathname.startsWith("/catalogo")?"/catalogo":pathname==="/engines"?"/engines?tab=interfaces":"/";
 return <header className="site-header">
  <Link href="/" className="site-brand" aria-label="Roforge — início"><span className="site-brand-mark"><Image src="/icon.svg" alt="" width={25} height={25} unoptimized/></span><strong>ROFORGE</strong></Link>
  <nav className="site-nav" aria-label="Navegação principal">{navigation.map(({href,title,Icon})=>href.startsWith("/engines")?<div key={href} className="site-nav-editor"><Link href={href} className={active===href?"active":""} aria-current={active===href?"page":undefined} title={title}><Icon size={16}/><span>{title}</span></Link><details className="site-editor-modes"><summary aria-label="Modos da Engine" title="Modos da Engine"><ChevronDown size={15}/></summary><div className="site-editor-modes-popover"><Link href="/engines?tab=interfaces"><Blocks size={16}/>Interfaces 2D / 3D</Link><Link href="/engines?tab=editor"><Gamepad2 size={16}/>Editor de jogos</Link><Link href="/engines?tab=geracao"><Cuboid size={16}/>Geração 3D</Link><Link href="/engines?tab=halftone">Halftone</Link></div></details></div>:<Link href={href} key={href} className={active===href?"active":""} aria-current={active===href?"page":undefined} title={title}><Icon size={16}/><span>{title}</span></Link>)}</nav>
  <div className="site-header-actions"><CommunityNotificationBell/><GoogleAuthControl/></div>
 </header>;
}
