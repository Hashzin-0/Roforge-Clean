import { classifySnowGesture,snowSpaceFree,type GestureIntent,type OccupiedSurface,type SnowAnchor,type SnowmanModel,type SnowSurfaceAPI,type SurfacePoint } from "./snowman-model";

type Options={
  host:HTMLElement;
  surface:()=>SnowSurfaceAPI|null;
  models:()=>readonly SnowmanModel[];
  blocked:()=>boolean;
  commit:(anchors:ReadonlyMap<string,SnowAnchor>)=>void;
};
type Track={id:string;base:SurfacePoint;position:SurfacePoint;from:SurfacePoint;to:SurfacePoint|null;t:number};
type Touch={id:number;x:number;y:number;intent:GestureIntent};
export type SnowFollow={stop:()=>void;geometryChanged:()=>void;dispose:()=>void};
const same=(a:SnowAnchor,b:SnowAnchor)=>a.key===b.key&&Math.abs(a.u-b.u)<.00001;
/** Local frame-loop, independent of React rendering and of the pet cursor.
 * Scroll measurements/manual input settle the exact supported coordinate. */
export function createSnowmanFollow({host,surface,models,blocked,commit}:Options):SnowFollow{
  const tracks=new Map<string,Track>();
  let frame=0,last=0,point:{x:number;y:number}|null=null,touch:Touch|null=null,disposed=false,manualPointer:number|null=null,rawTouch=false;
  const element=(id:string)=>host.querySelector<HTMLElement>(`[data-snowman-id="${id}"]`);
  function settle(onlyGrounded=false){
    const anchors=new Map<string,SnowAnchor>();
    for(const tr of [...tracks.values()]){
      if(onlyGrounded&&tr.to?.jump&&tr.t<1)continue;
      const p=tr.position,el=element(tr.id);
      if(el){el.style.left=p.x+"px";el.style.top=p.y+"px";el.style.removeProperty("transform");el.removeAttribute("data-snow-following");el.removeAttribute("data-snow-jumping");}
      const model=models().find(m=>m.id===tr.id);
      if(model&&!same(model.anchor,p.anchor))anchors.set(tr.id,p.anchor);
      tracks.delete(tr.id);
    }
    if(anchors.size)commit(anchors);
  }
  function stop(force=false){
    point=null;settle(!force);
    if(!force&&[...tracks.values()].some(t=>t.to?.jump)){
      if(!frame&&!disposed&&!document.hidden)frame=requestAnimationFrame(tick);
      return;
    }
    cancelAnimationFrame(frame);frame=0;last=0;
  }
  function start(){if(!frame&&!disposed&&!document.hidden&&!blocked()&&manualPointer===null)frame=requestAnimationFrame(tick);}
  const occupancy=(id:string,list:readonly SnowmanModel[],api:SnowSurfaceAPI):OccupiedSurface[]=>{
    const out:OccupiedSurface[]=[];
    for(const m of list){if(m.id===id)continue;const p=tracks.get(m.id)?.position??api.resolve(m.anchor);if(p)out.push({x:p.x,y:p.y,radius:m.radii[0]});const landing=tracks.get(m.id)?.to;if(landing?.jump)out.push({x:landing.x,y:landing.y,radius:m.radii[0]});}
    return out;
  };
  function paint(tr:Track){
    const el=element(tr.id);if(!el)return;
    el.style.transform=`translate3d(${tr.position.x-tr.base.x}px,${tr.position.y-tr.base.y}px,0)`;
    el.setAttribute("data-snow-following","");if(tr.to?.jump)el.setAttribute("data-snow-jumping","");else el.removeAttribute("data-snow-jumping");
  }
  function interpolate(from:SurfacePoint,to:SurfacePoint,t:number):SurfacePoint{
    const lift=to.jump?Math.min(32,9+Math.hypot(to.x-from.x,to.y-from.y)*.16)*4*t*(1-t):0;
    return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t-lift,label:to.label,
      anchor:from.anchor.key===to.anchor.key?{key:from.anchor.key,u:from.anchor.u+(to.anchor.u-from.anchor.u)*t}:t<.5?from.anchor:to.anchor};
  }
  function tick(now:number){
    frame=0;if(disposed||document.hidden){stop(true);return;}
    const onlyLand=blocked()||manualPointer!==null;if(onlyLand){point=null;settle(true);}
    const api=surface(),list=models();if(!api||!list.length){stop();return;}
    const dt=last?Math.min(.045,Math.max(0,(now-last)/1000)):.016;last=now;
    const target=point&&!onlyLand?api.hit(point.x,point.y,19):null;
    let moving=false;
    // Nearest actors move first, making their occupied footprint available
    // to following neighbors; they never converge onto the same position.
    const sorted=[...list].sort((a,b)=>{
      const pa=tracks.get(a.id)?.position??api.resolve(a.anchor),pb=tracks.get(b.id)?.position??api.resolve(b.anchor);
      if(!target||!pa||!pb)return 0;return Math.abs(pa.x-target.x)-Math.abs(pb.x-target.x);
    });
    for(const m of sorted){
      let tr=tracks.get(m.id);
      if(!tr){
        if(!target)continue;
        const origin=api.resolve(m.anchor);if(!origin)continue;
        const next=api.next(m.anchor,target,m.radii[0],occupancy(m.id,list,api));if(!next)continue;
        tr={id:m.id,base:origin,position:origin,from:origin,to:next,t:0};tracks.set(m.id,tr);
      }
      if(!tr.to&&target){const next=api.next(tr.position.anchor,target,m.radii[0],occupancy(m.id,list,api));if(next){tr.from=tr.position;tr.to=next;tr.t=0;}}
      if(!tr.to)continue;
      const dist=Math.hypot(tr.to.x-tr.from.x,tr.to.y-tr.from.y),speed=tr.to.jump?115:72+Math.min(30,m.radii[0]);
      const nextT=Math.min(1,tr.t+dt*speed/Math.max(.1,dist)),prospect=interpolate(tr.from,tr.to,nextT);
      if(!tr.to.jump&&!snowSpaceFree(tr.position,prospect,m.radii[0],occupancy(m.id,list,api))){tr.to=null;continue;}
      tr.t=nextT;tr.position=prospect;paint(tr);
      if(tr.t>=1){tr.position=tr.to;tr.from=tr.to;tr.to=null;paint(tr);}
      moving=true;
    }
    if(moving)frame=requestAnimationFrame(tick);
    else{last=0;settle();}
  }
  function target(x:number,y:number){point={x,y};start();}
  function onDown(e:PointerEvent){
    if(e.pointerType==="touch"&&rawTouch)return;
    stop();if(e.pointerType==="touch"){
      if(touch){touch.intent="scroll";return;}
      if(host.contains(e.target as Node)||blocked()||(e.target instanceof Element&&e.target.closest("button,a,input,textarea,select,[contenteditable=true]"))){manualPointer=e.pointerId;return;}
      touch={id:e.pointerId,x:e.clientX,y:e.clientY,intent:"pending"};
    }else manualPointer=e.pointerId;
  }
  function onMove(e:PointerEvent){
    if(e.pointerType==="touch"&&rawTouch)return;
    if(host.contains(e.target as Node)||blocked()){if(frame||tracks.size)stop();return;}
    if(e.pointerType==="touch"){
      if(!touch||e.pointerId!==touch.id||manualPointer!==null)return;
      touch.intent=classifySnowGesture(e.clientX-touch.x,e.clientY-touch.y,touch.intent);
      if(touch.intent==="follow")target(e.clientX,e.clientY);else if(touch.intent==="scroll")stop();
    }else if(e.buttons===0&&manualPointer===null)target(e.clientX,e.clientY);
  }
  function onUp(e:PointerEvent){
    if(e.pointerType==="touch"&&rawTouch)return;
    if(manualPointer===e.pointerId)manualPointer=null;
    if(!touch||touch.id!==e.pointerId)return;
    const t=touch;touch=null;
    if((t.intent==="pending"||t.intent==="follow")&&!blocked()&&!host.contains(e.target as Node))target(e.clientX,e.clientY);
  }
  function onCancel(e:PointerEvent){if(e.pointerType==="touch"&&rawTouch)return;if(manualPointer===e.pointerId)manualPointer=null;if(touch?.id===e.pointerId)touch=null;stop();}
  function onScroll(){if(touch)touch.intent="scroll";stop();}
  function onKey(e:KeyboardEvent){if(host.contains(e.target as Node))stop();}
  function onVisibility(){if(document.hidden){touch=null;manualPointer=null;stop(true);}}
  function onOut(e:PointerEvent){if(!e.relatedTarget&&e.pointerType!=="touch"){manualPointer=null;stop();}}
  function onBlur(){manualPointer=null;touch=null;stop();}
  // TouchEvents are passive and remain available after the browser
  // legitimately cancels PointerEvents to own its native pan. A horizontal
  // gesture classified once may follow, but a scroll never does.
  function onTouchStart(e:TouchEvent){
    rawTouch=true;manualPointer=null;stop();
    if(e.touches.length!==1||host.contains(e.target as Node)||blocked()||(e.target instanceof Element&&e.target.closest("button,a,input,textarea,select,[contenteditable=true]"))){touch=null;return;}
    const t=e.changedTouches[0];if(t)touch={id:t.identifier,x:t.clientX,y:t.clientY,intent:"pending"};
  }
  function onTouchMove(e:TouchEvent){
    if(!touch||e.touches.length!==1||blocked())return;const t=Array.from(e.changedTouches).find(v=>v.identifier===touch!.id);
    if(!t)return;touch.intent=classifySnowGesture(t.clientX-touch.x,t.clientY-touch.y,touch.intent);
    if(touch.intent==="follow")target(t.clientX,t.clientY);else if(touch.intent==="scroll")stop();
  }
  function onTouchEnd(e:TouchEvent){
    if(!touch)return;const t=Array.from(e.changedTouches).find(v=>v.identifier===touch!.id);if(!t)return;
    const lastTouch=touch;touch=null;if(lastTouch.intent!=="scroll"&&!blocked())target(t.clientX,t.clientY);
  }
  function onTouchCancel(){touch=null;manualPointer=null;stop();}

  window.addEventListener("pointerdown",onDown,{passive:true,capture:true});
  window.addEventListener("pointermove",onMove,{passive:true,capture:true});
  window.addEventListener("pointerup",onUp,{passive:true,capture:true});
  window.addEventListener("pointercancel",onCancel,{passive:true,capture:true});
  window.addEventListener("pointerout",onOut,{passive:true});
  window.addEventListener("blur",onBlur);
  window.addEventListener("touchstart",onTouchStart,{passive:true,capture:true});
  window.addEventListener("touchmove",onTouchMove,{passive:true,capture:true});
  window.addEventListener("touchend",onTouchEnd,{passive:true,capture:true});
  window.addEventListener("touchcancel",onTouchCancel,{passive:true,capture:true});
  window.addEventListener("scroll",onScroll,{passive:true,capture:true});
  window.addEventListener("resize",onScroll,{passive:true});
  window.addEventListener("keydown",onKey,true);
  document.addEventListener("visibilitychange",onVisibility);
  function geometryChanged(){
    point=null;const api=surface();
    if(!api){stop(true);return;}
    settle(true);
    for(const tr of tracks.values()){
      if(!tr.to?.jump)continue;
      const m=models().find(m=>m.id===tr.id),a=api.resolve(tr.from.anchor),b=api.resolve(tr.to.anchor),base=m?api.resolve(m.anchor):null;
      if(!a||!b||!base){tr.position=tr.t<.5?tr.from:tr.to;tr.to=null;continue;}
      tr.from=a;tr.to={...b,jump:true};tr.base=base;tr.position=interpolate(a,tr.to,tr.t);paint(tr);
    }
    stop();
  }
  return {stop:()=>stop(),geometryChanged,dispose(){
    stop(true);disposed=true;
    window.removeEventListener("pointerdown",onDown,true);window.removeEventListener("pointermove",onMove,true);
    window.removeEventListener("pointerup",onUp,true);window.removeEventListener("pointercancel",onCancel,true);
    window.removeEventListener("pointerout",onOut);window.removeEventListener("blur",onBlur);
    window.removeEventListener("touchstart",onTouchStart,true);window.removeEventListener("touchmove",onTouchMove,true);
    window.removeEventListener("touchend",onTouchEnd,true);window.removeEventListener("touchcancel",onTouchCancel,true);window.removeEventListener("scroll",onScroll,true);window.removeEventListener("resize",onScroll);
    window.removeEventListener("keydown",onKey,true);document.removeEventListener("visibilitychange",onVisibility);
  }};
}
