"use client";

import type {ReactNode} from "react";
import {ArrowRight} from "lucide-react";
import {useVisualFeature} from "@/lib/use-visual-experience";
import {useLazyVisualModule} from "@/lib/use-lazy-visual-module";
const loadEffect=()=>import("./slingshot-effect").then(mod=>mod.Slingshot);
type Props={children?:ReactNode;mirror?:boolean;stage?:"row"|"card";power?:number;bounce?:number};
export function Slingshot(props:Props){
 const allowed=useVisualFeature("cardFeedback");
 const Effect=useLazyVisualModule(allowed&&!props.mirror,loadEffect);
 return Effect?<Effect {...props}/>:<span className="sls" data-sls-stage={props.stage??"row"}
  data-sls-mirror={props.mirror?"yes":undefined} aria-hidden="true"><span className="sls-arrow">{props.children??<ArrowRight size={28} strokeWidth={2}/>}</span></span>;
}
