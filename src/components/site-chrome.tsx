"use client";
import {usePathname} from "next/navigation";
import dynamic from "next/dynamic";
import {VisualPreferences} from "@/components/visual-preferences";
import {SiteHeader,type HeaderVariant} from "@/components/site-header";
import {RoforgeVoiceAgent} from "@/components/voice/roforge-voice-agent";
import {type ReactNode} from "react";
import {ThemeCordProvider} from "@/components/ui/theme-cord-context";
import {ThemePullCord} from "@/components/ui/theme-pull-cord";

const CursorPetEffect=dynamic(()=>import("@/components/cursor-pet").then(module=>module.CursorPetEffect),{ssr:false});

/** Shared header and voice dock mounted at their visual seam. */
export function SiteChrome({children}:{children:ReactNode}) {
 const pathname=usePathname()??"/";
 const isAdmin=pathname==="/admin"||pathname.startsWith("/admin/");
 const utility=["/auth","/oauth"].some(base=>pathname===base||pathname.startsWith(base+"/"));
 const profile=pathname==="/perfil"||pathname.startsWith("/perfil/");
 const studio=pathname==="/preview/editor"||pathname==="/engines";
 const isolated=studio;
 const voiceEnabled=!utility&&!isAdmin;
 const variant:HeaderVariant=profile?"profile":pathname==="/"?"home":pathname==="/catalogo"?"catalog":"standard";
 const cordEnabled=!utility&&!isAdmin&&!studio;
 return <ThemeCordProvider enabled={cordEnabled}>
  <VisualPreferences/>
  {!utility&&!isAdmin&&!studio&&<CursorPetEffect/>}
  {!isolated&&<div className="site-layout-header" data-header-variant={variant}><SiteHeader variant={variant} voiceDock={voiceEnabled}/></div>}
  {voiceEnabled&&<RoforgeVoiceAgent/>}
  {cordEnabled&&<ThemePullCord/>}
  {children}
 </ThemeCordProvider>;
}

