"use client";
import {usePathname} from "next/navigation";
import {VisualPreferences} from "@/components/visual-preferences";
import {ReferenceNav} from "./reference/reference-shell";
import {SiteHeader} from "@/components/site-header";
import {RoforgeVoiceAgent} from "@/components/voice/roforge-voice-agent";
import {type ReactNode} from "react";
import {ThemePullCord} from "@/components/ui/theme-pull-cord";

/** Shared header and voice dock mounted at their visual seam. */
export function SiteChrome({children}:{children:ReactNode}) {
 const pathname=usePathname()??"/";
 const excluded=["/admin","/auth","/oauth"].some(base=>pathname===base||pathname.startsWith(base+"/"));
 const profile=pathname==="/perfil"||pathname.startsWith("/perfil/");
 const isolated=profile||pathname==="/preview/editor"||pathname==="/engines"||pathname==="/"||pathname==="/catalogo"||excluded;
 return <>
  <VisualPreferences/>
  {!isolated&&(pathname.startsWith("/catalogo/skill/")&&pathname.split("/")[3]
   ?<div className="rf-home-reference ready skill-home-nav"><ReferenceNav variant="home" detail/></div>
   :<div className="site-shell site-layout-header"><SiteHeader/></div>)}
  {!excluded&&!profile&&<RoforgeVoiceAgent/>}
  {!excluded&&pathname!=="/preview/editor"&&pathname!=="/engines"&&<ThemePullCord/>}
  {children}
 </>;
}

