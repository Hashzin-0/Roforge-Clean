import { StudioInbox } from "@/components/studio-inbox";
import {PrivacyConsentBanner,AccountRestrictionOverlay,SiteLegalFooter,TermsAcceptanceBanner} from "@/components/security/privacy-banner";
import type {Metadata,Viewport} from "next";
import {SiteChrome} from "@/components/site-chrome";
import {PwaRegistration} from "@/components/pwa-registration";
import "./globals.css";
import "./studio-workbench.css";
import "./halftone-studio.css";
import "./catalog-studio.css";
import "./cinema.css";
import "./export-dialog.css";
import "./page-transitions.css";
import "./community.css";
import "./profile-cinema.css";
import "./mcp-consent.css";
import "./admin.css";
import "./adaptive-catalog.css";
import "./voice-agent.css";
import "./cinematic-catalog.css";
import "./catalog-contours.css";
import "./catalog-detail-cinema.css";
import "@fontsource-variable/inter";
import "../components/ui/vendor/pullcord/pullcord.css";
import "./theme-switch.css";
import "./site-header-contour.css";
import {VISUAL_EXPERIENCE_BOOTSTRAP} from "@/lib/visual-experience";
import {THEME_BOOTSTRAP} from "@/components/ui/theme-preference";
import {PageTransition} from "@/components/page-transition";
import {CatalogMotion} from "@/components/catalog/catalog-motion";
export const metadata:Metadata={
 title:{default:"Roforge — Roblox UI Forge",template:"%s | Roforge"},
 description:"Editor de interfaces Roblox 2D e 3D, integração Roblox Studio, comunidade e catálogo de Skills, agentes, MCPs, APIs, Vaults e Assets.",
 applicationName:"Roforge",
 manifest:"/manifest.webmanifest",
 icons:{icon:[{url:"/icon.svg",type:"image/svg+xml"},{url:"/favicon.ico",sizes:"any",type:"image/x-icon"}],apple:"/apple-touch-icon.png"},
 appleWebApp:{capable:true,title:"Roforge",statusBarStyle:"black-translucent"}
};
export const viewport:Viewport={themeColor:"#101910",width:"device-width",initialScale:1};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="pt-BR" data-theme="dark" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:THEME_BOOTSTRAP+";"+VISUAL_EXPERIENCE_BOOTSTRAP}}/></head><body><PwaRegistration/><StudioInbox/><PageTransition><CatalogMotion><SiteChrome>{children}</SiteChrome></CatalogMotion></PageTransition><SiteLegalFooter/><PrivacyConsentBanner/><TermsAcceptanceBanner/><AccountRestrictionOverlay/></body></html>;}
