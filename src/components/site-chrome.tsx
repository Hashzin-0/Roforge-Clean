"use client";
import {usePathname} from "next/navigation";
import {CursorPetGate} from "@/components/cursor-pet-gate";
import {VisualPreferences} from "@/components/visual-preferences";
import {SiteHeader,type HeaderVariant} from "@/components/site-header";
import {RoforgeVoiceAgent} from "@/components/voice/roforge-voice-agent";
import {useCallback,useRef,useState,type ReactNode} from "react";
import {ThemeCordProvider} from "@/components/ui/theme-cord-context";
import {useVisualFeature} from "@/lib/use-visual-experience";
import {ThemePullCord} from "@/components/ui/theme-pull-cord";
import {SeasonalExperience} from "@/components/seasonal/seasonal-experience";
import {AdminViradaPreview} from "@/components/seasonal/admin-virada-preview";
import {GoogleOneTap} from "@/components/auth/google-one-tap";
import {HeaderClockDock} from "@/components/header-clock-dock";



/** Shared header and voice dock mounted at their visual seam. */
export function SiteChrome({children}:{children:ReactNode}) {
 const immersiveTheme=useVisualFeature("routeCinema");
 const pathname=usePathname()??"/";
 const isAdmin=pathname==="/admin"||pathname.startsWith("/admin/");
 const utility=["/auth","/oauth"].some(base=>pathname===base||pathname.startsWith(base+"/"));
 const profile=pathname==="/perfil"||pathname.startsWith("/perfil/");
 const studio=pathname==="/preview/editor"||pathname==="/engines";
 const isolated=studio;
 const voiceEnabled=!utility;
 const variant:HeaderVariant=profile?"profile":pathname==="/"?"home":pathname==="/catalogo"?"catalog":isAdmin?"admin":"standard";
 const cordEnabled=!utility&&!studio;
 const [previewRun,setPreviewRun]=useState(0);
 const previewSequence=useRef(0);
 const startPreview=useCallback(()=>{
  previewSequence.current=Math.max(performance.now(),previewSequence.current+.01);
  setPreviewRun(previewSequence.current);
 },[]);
 const endPreview=useCallback(()=>setPreviewRun(0),[]);
 const clockPreview={previewRun,onPreviewEnd:endPreview,adminControl:!utility?<AdminViradaPreview onPreview={startPreview}/>:undefined};
 return <ThemeCordProvider enabled={cordEnabled&&immersiveTheme}>
  <VisualPreferences/>
  {!utility&&!studio&&!isAdmin&&!pathname.startsWith("/discord/")&&!pathname.startsWith("/studio/")&&pathname!=="/equipe"&&<GoogleOneTap/>}
  {!utility&&!studio&&<CursorPetGate/>}
  {!isolated&&<div className="site-layout-header" data-header-variant={variant}><SiteHeader variant={variant} voiceDock={voiceEnabled} clockPreview={clockPreview}/></div>}
  {isolated&&<HeaderClockDock standalone {...clockPreview}/>}
  {voiceEnabled&&<RoforgeVoiceAgent/>}
  {cordEnabled&&<ThemePullCord/>}
  {children}
  <SeasonalExperience previewActive={previewRun>0}/>
 </ThemeCordProvider>;
}

