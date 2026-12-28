"use client";
import {lazy,Suspense} from "react";
import {useVisualExperience} from "@/lib/use-visual-experience";
import type {MotionValue} from "motion/react";

const Visual=lazy(()=>import("./elastic-label-effects").then(m=>({default:m.ElasticLabelEffects})));
type LabelProps={children:string;heading?:boolean;active?:boolean;row?:boolean;ambient?:boolean};
type FeedbackProps={children:string;decorative?:boolean;spotlight?:MotionValue<number>;bounce?:boolean};

const Feedback=lazy(()=>import("./elastic-label-effects").then(m=>({default:m.ElasticFeedbackTextEffects})));

export function ElasticLabel(props:LabelProps){
 const {preferences,gates}=useVisualExperience();
 const plain=<span className="rf-elastic-label">{props.children}</span>;
 const ambient=props.ambient&&(preferences.mode==="full"||preferences.overrides.textEffects===true);
 return gates.textEffects?<Suspense fallback={plain}><Visual {...props} ambient={ambient}/></Suspense>:plain;
}

export function ElasticFeedbackText(props:FeedbackProps){
 const {gates}=useVisualExperience();
 const plain=<span aria-hidden={props.decorative||undefined}>{props.children}</span>;
 return gates.textEffects?<Suspense fallback={plain}><Feedback {...props}/></Suspense>:plain;
}
