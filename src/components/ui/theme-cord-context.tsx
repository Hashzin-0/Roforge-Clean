"use client";

import {createContext,useContext,useState,type ReactNode} from "react";

const CordContext=createContext<{hidden:boolean;toggle:()=>void;anchor:HTMLButtonElement|null;setAnchor:(node:HTMLButtonElement|null)=>void}|null>(null);

export function ThemeCordProvider({enabled,children}:{enabled:boolean;children:ReactNode}){
 const [hidden,setHidden]=useState(false);
 const [anchor,setAnchor]=useState<HTMLButtonElement|null>(null);
 return <CordContext.Provider value={enabled?{hidden,anchor,setAnchor,toggle:()=>setHidden(old=>!old)}:null}>{children}</CordContext.Provider>;
}

export const useThemeCord=()=>useContext(CordContext);
