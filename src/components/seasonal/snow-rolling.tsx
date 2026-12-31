"use client";
import {useEffect,useRef,type CSSProperties,type PointerEvent as ReactPointerEvent} from "react";
import {type SnowAnchor,type SurfacePoint} from "./snowman-model";
import type {SnowEngine,SnowHit} from "./snow-surface-engine";
import styles from "./christmas-scene.module.css";

export type LooseSnowball={id:string;anchor:SnowAnchor;mass:number};
type Drop=(mass:number,x:number,y:number,fallback:SnowAnchor,id?:string)=>void;
type Shared={surface:()=>SnowEngine|null;blocked:()=>boolean;drop:Drop};
export const rollingRadius=(mass:number)=>Math.max(12,Math.min(60,11+Math.cbrt(Math.max(0,mass))*2.15));
/** Sample the whole path, not just pointermove endpoints: coalesced mobile
 * events cannot skip a strip of snow. Mass is removed from the same height
 * field that paints it. */
export function rollAlong(surface:SnowEngine,from:{x:number;y:number},to:{x:number;y:number},mass:number){
 const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy),n=Math.max(1,Math.ceil(d/3));
 for(let i=1;i<=n;i++){
  const t=i/n;mass+=surface.roll(from.x+dx*t,from.y+dy*t,rollingRadius(mass));
 }
 return mass;
}
function ghostAt(el:HTMLDivElement|null,x:number,y:number,mass:number,angle:number){
 if(!el)return;el.hidden=false;el.style.transform="translate3d("+x+"px,"+y+"px,0)";
 el.style.setProperty("--ball-size",rollingRadius(mass)*2+"px");el.style.setProperty("--roll-angle",angle+"rad");
}
type Gesture={id:number;x:number;y:number;lastX:number;lastY:number;hit:SnowHit;anchor:SnowAnchor;mass:number;angle:number;started:boolean;timer:number};
/** Long press on an actual deposit, then roll. Touch scrolling is left native
 * until the hold is recognized; only that gesture's touchmove is cancelled. */
export function SnowRolling({surface,blocked,drop,onHold}:Shared&{onHold:(held:boolean)=>void}){
 const ghost=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  let g:Gesture|null=null,clickUntil=0,clickX=0,clickY=0;
  const clear=()=>{if(g){window.clearTimeout(g.timer);if(g.started)onHold(false);}g=null;if(ghost.current)ghost.current.hidden=true;};
  const begin=()=>{
   if(!g||blocked())return;
   const api=surface();if(!api){clear();return;}
   const mass=api.roll(g.x,g.y,16);if(mass<=0){clear();return;}
   g.started=true;g.mass=mass;onHold(true);ghostAt(ghost.current,g.x,g.y,g.mass,0);
  };
  const down=(id:number,x:number,y:number,target:EventTarget|null)=>{
   if(g||blocked()||!(target instanceof Element)||target.closest("[data-christmas-scene],input,textarea,select,[contenteditable=true]"))return;
   const api=surface(),hit=api?.snowHit(x,y,11),p=api?.hit(x,y,23);if(!hit||!p)return;
   g={id,x,y,lastX:x,lastY:y,hit,anchor:p.anchor,mass:0,angle:0,started:false,timer:window.setTimeout(begin,260)};
  };
  const move=(id:number,x:number,y:number,touch:boolean)=>{
   if(!g||g.id!==id)return false;
   if(!g.started&&Math.hypot(x-g.x,y-g.y)>8){
    if(touch){clear();return false;}window.clearTimeout(g.timer);begin();
   }
   if(!g?.started)return false;
   const api=surface();if(!api){clear();return false;}
   const distance=Math.hypot(x-g.lastX,y-g.lastY);
   g.mass=rollAlong(api,{x:g.lastX,y:g.lastY},{x,y},g.mass);
   g.angle+=Math.sign(x-g.lastX||1)*distance/Math.max(1,rollingRadius(g.mass));
   const at=api.hit(x,y,24);if(at)g.anchor=at.anchor;
   g.lastX=x;g.lastY=y;ghostAt(ghost.current,x,y,g.mass,g.angle);return true;
  };
  const end=(id:number,x:number,y:number,cancel=false)=>{
   if(!g||g.id!==id)return;
   const current=g;clear();
   if(!current.started)return;
   clickUntil=performance.now()+450;clickX=x;clickY=y;
   drop(current.mass,cancel?current.lastX:x,cancel?current.lastY:y,current.anchor);
  };
  const pointerDown=(e:PointerEvent)=>{if(e.pointerType!=="touch"&&e.isPrimary&&e.button===0)down(e.pointerId,e.clientX,e.clientY,e.target);};
  const pointerMove=(e:PointerEvent)=>{if(e.pointerType!=="touch"&&move(e.pointerId,e.clientX,e.clientY,false)&&e.cancelable)e.preventDefault();};
  const pointerUp=(e:PointerEvent)=>{if(e.pointerType!=="touch")end(e.pointerId,e.clientX,e.clientY,e.type==="pointercancel");};
  const touchStart=(e:TouchEvent)=>{if(e.touches.length!==1){if(g)end(g.id,g.lastX,g.lastY,true);return;}const t=e.changedTouches[0];down(t.identifier,t.clientX,t.clientY,e.target);};
  const touchMove=(e:TouchEvent)=>{if(!g)return;const t=Array.from(e.changedTouches).find(t=>t.identifier===g?.id);
   if(t&&move(t.identifier,t.clientX,t.clientY,true)&&e.cancelable)e.preventDefault();};
  const touchEnd=(e:TouchEvent)=>{if(!g)return;const t=Array.from(e.changedTouches).find(t=>t.identifier===g?.id);if(!t)return;
   if(g.started&&e.cancelable)e.preventDefault();end(t.identifier,t.clientX,t.clientY,e.type==="touchcancel");};
  const click=(e:MouseEvent)=>{if(performance.now()<clickUntil&&Math.hypot(e.clientX-clickX,e.clientY-clickY)<24){clickUntil=0;e.preventDefault();e.stopImmediatePropagation();}};
  const context=(e:MouseEvent)=>{if(g?.started)e.preventDefault();};
  const scroll=()=>{if(g&&!g.started)clear();};
  const key=(e:KeyboardEvent)=>{if(e.key==="Escape"&&g){if(g.started)end(g.id,g.lastX,g.lastY,true);else clear();}};
  window.addEventListener("pointerdown",pointerDown,true);window.addEventListener("pointermove",pointerMove,{capture:true,passive:false});
  window.addEventListener("pointerup",pointerUp,true);window.addEventListener("pointercancel",pointerUp,true);
  window.addEventListener("touchstart",touchStart,{capture:true,passive:true});window.addEventListener("touchmove",touchMove,{capture:true,passive:false});
  window.addEventListener("touchend",touchEnd,{capture:true,passive:false});window.addEventListener("touchcancel",touchEnd,{capture:true,passive:false});
  window.addEventListener("click",click,true);window.addEventListener("contextmenu",context,true);window.addEventListener("scroll",scroll,true);window.addEventListener("keydown",key,true);
  return()=>{clear();window.removeEventListener("pointerdown",pointerDown,true);window.removeEventListener("pointermove",pointerMove,true);
   window.removeEventListener("pointerup",pointerUp,true);window.removeEventListener("pointercancel",pointerUp,true);
   window.removeEventListener("touchstart",touchStart,true);window.removeEventListener("touchmove",touchMove,true);
   window.removeEventListener("touchend",touchEnd,true);window.removeEventListener("touchcancel",touchEnd,true);
   window.removeEventListener("click",click,true);window.removeEventListener("contextmenu",context,true);window.removeEventListener("scroll",scroll,true);window.removeEventListener("keydown",key,true);};
 },[surface,blocked,drop,onHold]);
 return <div ref={ghost} className={styles.rollingGhost} hidden aria-hidden="true"><span className={styles.rollingBall}/></div>;
}
/** Only balls actually made by the visitor exist. Their touch targets capture
 * the pointer, retain the grab offset, and remain visible throughout a drag. */
export function LooseSnowballs({balls,locate,surface,blocked,drop}:{balls:readonly LooseSnowball[];
 locate:(anchor:SnowAnchor)=>SurfacePoint|null}&Shared){
 const drag=useRef<{id:string;pointer:number;x:number;y:number;lastX:number;lastY:number;ox:number;oy:number;mass:number;angle:number;el:HTMLButtonElement}|null>(null);
 function start(e:ReactPointerEvent<HTMLButtonElement>,ball:LooseSnowball,at:SurfacePoint){
  if(e.button!==0||drag.current)return;e.stopPropagation();
  drag.current={id:ball.id,pointer:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,
   ox:at.x-e.clientX,oy:at.y-e.clientY,mass:ball.mass,angle:0,el:e.currentTarget};
  blocked();e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.dataset.dragging="true";
 }
 function move(e:ReactPointerEvent<HTMLButtonElement>){
  const d=drag.current;if(!d||d.pointer!==e.pointerId)return;
  const api=surface(),dist=Math.hypot(e.clientX-d.lastX,e.clientY-d.lastY);
  if(api)d.mass=rollAlong(api,{x:d.lastX,y:d.lastY},{x:e.clientX,y:e.clientY},d.mass);
  d.angle+=dist/Math.max(1,rollingRadius(d.mass));d.lastX=e.clientX;d.lastY=e.clientY;
  d.el.style.left=e.clientX+d.ox+"px";d.el.style.top=e.clientY+d.oy+"px";
  d.el.style.setProperty("--ball-size",rollingRadius(d.mass)*2+"px");d.el.style.setProperty("--roll-angle",d.angle+"rad");e.stopPropagation();
 }
 function finish(e:ReactPointerEvent<HTMLButtonElement>,ball:LooseSnowball,cancel=false){
  const d=drag.current;if(!d||d.pointer!==e.pointerId)return;drag.current=null;e.stopPropagation();
  delete d.el.dataset.dragging;d.el.style.removeProperty("--roll-angle");d.el.style.removeProperty("--ball-size");
  if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
  if(!cancel&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>4)drop(d.mass,e.clientX,e.clientY,ball.anchor,ball.id);
 }
 return <div className={styles.looseWorld}>{balls.map(ball=>{
  const at=locate(ball.anchor);if(!at)return null;
  return <button key={ball.id} type="button" data-loose-snowball-id={ball.id} className={styles.looseBall}
   aria-label="Bola de neve; arraste para juntar ou mover"
   style={{left:at.x,top:at.y,"--ball-size":rollingRadius(ball.mass)*2+"px"} as CSSProperties}
   onPointerDown={e=>start(e,ball,at)} onPointerMove={move} onPointerUp={e=>finish(e,ball)}
   onPointerCancel={e=>finish(e,ball,true)} onLostPointerCapture={e=>finish(e,ball,true)}>
   <span className={styles.rollingBall} aria-hidden="true"/>
  </button>;
 })}</div>;
}
