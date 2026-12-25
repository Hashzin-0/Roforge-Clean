import {fractureBounds,fractureClip,fractureEdge,type FracturePoint} from "./theme-fracture-geometry";
import type {SiteTheme} from "./theme-preference";

type Cancel=()=>void;
let current:Cancel|undefined;
export function changeThemeWithFracture(next:SiteTheme,point:FracturePoint,commit:()=>void){
 current?.();
 const root=document.documentElement;
 if(matchMedia("(prefers-reduced-motion: reduce)").matches||root.dataset.motion==="off"||document.visibilityState==="hidden"){
  commit();return;
 }
 const {origin,radius}=fractureBounds(point,innerWidth,innerHeight);
 const edge=document.createElement("div");
 edge.className="rf-theme-fault-light";
 edge.setAttribute("aria-hidden","true");
 edge.dataset.destination=next;
 let alive=true,transition:ViewTransition|undefined;
 const animations:Animation[]=[];
 function cancel(){
  if(!alive)return;
  alive=false;
  transition?.skipTransition();
  animations.forEach(animation=>animation.cancel());
  edge.remove();delete root.dataset.themeFracture;
  if(current===cancel)current=undefined;
 }
 current=cancel;
 const run=(frames:Keyframe[],options:KeyframeAnimationOptions)=>{const animation=root.animate(frames,options);animations.push(animation);return animation;};
 if(typeof document.startViewTransition!=="function"){
  const veil=document.createElement("div");
  veil.className="rf-theme-fault-fallback";veil.dataset.destination=next;veil.setAttribute("aria-hidden","true");
  document.body.appendChild(veil);
  const start=veil.animate([{clipPath:fractureClip(origin,1)},{clipPath:fractureClip(origin,radius)}],
   {duration:430,easing:"cubic-bezier(.38,.02,.28,1)",fill:"both"});
  animations.push(start);
  void start.finished.then(()=>{
   if(!alive)return;
   commit();
   const clear=veil.animate([{opacity:1},{opacity:0}],{duration:260,easing:"ease-out",fill:"forwards"});
   animations.push(clear);
   return clear.finished;
  }).catch(()=>{}).finally(()=>{veil.remove();cancel();});
  return;
 }
 root.dataset.themeFracture=next;
 try{
  transition=document.startViewTransition(()=>{
   if(!alive)return;
   commit();document.body.appendChild(edge);
  });
 }catch{commit();cancel();return;}
 const effect=transition;
 void effect.ready.then(()=>{
  if(!alive)return;
  const positions=[.002,.025,.17,.56,.88,1];
  const times=[0,.10,.24,.55,.80,1];
  const options={duration:1020,easing:"linear",fill:"both"} as const;
  // A crooked front replaces the actual old pixels. The advance hesitates
  // near the switch, cracks open fast, then clears the opposite corners.
  run(positions.map((value,i)=>({clipPath:fractureClip(origin,radius*value),offset:times[i]})),
   {...options,pseudoElement:"::view-transition-new(root)"});
  run(positions.map((value,i)=>({clipPath:fractureEdge(origin,radius*value,[3,11,22,18,9,2][i]),
   opacity:[0,.91,.85,.64,.26,0][i],offset:times[i]})),{...options,pseudoElement:"::view-transition-new(rf-theme-fault-edge)"});
  run([{filter:"none"},{filter:next==="light"?"brightness(.87) saturate(.86)":"brightness(.77) saturate(.92)",offset:.60},{filter:"none"}],
   {...options,pseudoElement:"::view-transition-old(root)"});
 }).catch(()=>{/* Unsupported pseudo animation or an intervening navigation: the palette has already been saved. */});
 void effect.finished.catch(()=>{}).then(()=>{if(alive)cancel();});
}
