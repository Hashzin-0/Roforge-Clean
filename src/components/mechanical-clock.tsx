"use client";
import {lazy,Suspense,type ReactNode} from "react";
import styles from "./mechanical-clock.module.css";
const ClockRenderer=lazy(()=>import("./mechanical-clock-renderer").then(m=>({default:m.MechanicalClockRenderer})));
/** The detailed model is fetched only while a clock is visible. A native SVG
 * remains usable if WebGL or the asset is unavailable. */
export function MechanicalClock({now,finaleTarget,enabled=true,fallback,className=""}:{
 now:()=>number;finaleTarget?:number;enabled?:boolean;fallback:ReactNode;className?:string;
}){
 return <div className={`${styles.clock} ${className}`}>
  {enabled?<Suspense fallback={fallback}><ClockRenderer now={now} finaleTarget={finaleTarget} fallback={fallback}/></Suspense>:fallback}
 </div>;
}
