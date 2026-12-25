"use client";
import {usePathname} from "next/navigation";
import {VisualPreferences} from "@/components/visual-preferences";
import {SiteHeader} from "@/components/site-header";
import {RoforgeVoiceAgent} from "@/components/voice/roforge-voice-agent";
import {type ReactNode} from "react";
import {ThemeCordProvider} from "@/components/ui/theme-cord-context";
import {ThemePullCord} from "@/components/ui/theme-pull-cord";

/** Shared header and voice dock mounted at their visual seam. */
export function SiteChrome({children}:{children:ReactNode}) {
 const pathname=usePathname()??"/";
 const excluded=["/admin","/auth","/oauth"].some(base=>pathname===base||pathname.startsWith(base+"/"));
 const profile=pathname==="/perfil"||pathname.startsWith("/perfil/");
 const isolated=profile||pathname==="/preview/editor"||pathname==="/engines"||pathname==="/"||pathname==="/catalogo"||excluded;
 const cordEnabled=!excluded&&pathname!=="/preview/editor"&&pathname!=="/engines";
 return <ThemeCordProvider enabled={cordEnabled}>
  <VisualPreferences/>
  {!isolated&&<div className="site-shell site-layout-header"><SiteHeader/></div>}
  {!excluded&&!profile&&<RoforgeVoiceAgent/>}
  {cordEnabled&&<ThemePullCord/>}
  {children}
 </ThemeCordProvider>;
}

