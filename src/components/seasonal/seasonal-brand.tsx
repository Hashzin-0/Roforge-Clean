"use client";
import type {ReactNode} from "react";
import {X} from "lucide-react";
import Link from "next/link";
import {dismissSeasonalTheme,useSeasonalTheme} from "@/lib/use-seasonal-theme";

/** The tiny close glyph is only for a celebration activated by the calendar. */
export function SeasonalBrand({children}:{children:ReactNode}){
 const {active,source}=useSeasonalTheme();
 const name=active==="christmas"?"Natal":"Ano Novo";
 return <span className="rf-seasonal-brand">
  {children}
  {source==="automatic"&&active&&<button type="button" className="rf-seasonal-dismiss"
   onClick={dismissSeasonalTheme} aria-label={`Desativar ${name} nesta comemoração`}
   title={`Desativar ${name} nesta comemoração`}><X size={11} strokeWidth={2.1} aria-hidden="true"/></button>}
 </span>;
}

/** Other Engine modes do not have a wordmark in their navigation rail. */
export function SeasonalEngineBrand(){
 const {source}=useSeasonalTheme();
 if(source!=="automatic")return null;
 return <SeasonalBrand><Link href="/" className="rf-site-reference-brand" aria-label="Roforge — início">ROFORGE</Link></SeasonalBrand>;
}
