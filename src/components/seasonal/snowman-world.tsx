"use client";
import {useRef,useState,type CSSProperties,type KeyboardEvent,type PointerEvent as ReactPointerEvent} from "react";
import {attachDefault,circles,movePartByKey,partIsBranch,partNames,snapSnowPart,type PartKind,type SnowmanModel,type SnowPart,type SnowSurfaceAPI,type SurfacePoint} from "./snowman-model";
import styles from "./christmas-scene.module.css";

type Props={
  models:readonly SnowmanModel[];
  locate:(m:SnowmanModel)=>SurfacePoint|null;
  surface:SnowSurfaceAPI|null;
  update:(id:string,next:SnowmanModel)=>void;
  remove:(id:string)=>void;
  status:(message:string)=>void;
  armed:boolean;
  placeOn:(id:string)=>void;
  animated:boolean;
};
type Drag={id:string;kind:PartKind|"body";pointer:number;x:number;y:number;offsetX:number;offsetY:number;rootX:number;rootY:number;angle:number;root:string;moved:boolean};
const partSize=(kind:PartKind)=>partIsBranch(kind)?62:kind==="hat"?36:kind==="scarf"?43:kind==="nose"?30:18;
const partDelay=(kind:PartKind)=>({leftBranch:0,rightBranch:100,leftEye:250,rightEye:340,nose:480,hat:0,scarf:160})[kind];
export function PartArt({kind,id,grip=0}:{kind:PartKind;id:string;grip?:number}){
  const uid="rf-snow-"+id.replace(/[^a-zA-Z0-9_-]/g,"");
  if(partIsBranch(kind))return <svg viewBox="0 0 80 44" aria-hidden="true" className={styles.partSvg} style={{"--twig-grip":grip+"deg"} as CSSProperties}>
    <defs><linearGradient id={uid} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#c69658"/><stop offset=".38" stopColor="#986333"/><stop offset=".72" stopColor="#6c4024"/><stop offset="1" stopColor="#422818"/></linearGradient></defs>
    <path d="M2 19Q17 15 29 20L48 21Q49 24 45 27L27 26Q14 24 3 28Z" fill={`url(#${uid})`} stroke="#4d301f" strokeWidth=".8"/>
    <path d="M5 20Q19 17 30 22L45 22" fill="none" stroke="#d4a46b" strokeWidth="1.2" strokeLinecap="round"/>
    <g className={styles.fingerA} style={{transformOrigin:"47px 23px"}}>
      <path d="M45 21Q56 17 60 7Q64 2 66 5Q67 10 61 15L50 25Z" fill={`url(#${uid})`} stroke="#55331c" strokeWidth=".65"/><path d="M50 21Q59 15 62 7" fill="none" stroke="#dbad71" strokeWidth=".7"/>
    </g>
    <g className={styles.fingerB} style={{transformOrigin:"48px 24px"}}>
      <path d="M46 21Q57 20 65 20L78 18Q80 21 77 24L61 25L47 27Z" fill={`url(#${uid})`} stroke="#56371e" strokeWidth=".65"/><path d="M53 22L73 21" stroke="#d5a468" strokeWidth=".65"/>
    </g>
    <g className={styles.fingerC} style={{transformOrigin:"47px 25px"}}>
      <path d="M46 23Q58 26 63 35L66 41Q64 43 61 40L55 33L47 28Z" fill={`url(#${uid})`} stroke="#55331c" strokeWidth=".65"/><path d="M53 28L62 37" stroke="#dbad71" strokeWidth=".7"/>
    </g>
  </svg>;
  if(kind==="nose")return <svg viewBox="0 0 48 24" aria-hidden="true" className={styles.partSvg}><defs><linearGradient id={uid} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffc56a"/><stop offset=".46" stopColor="#f18b2a"/><stop offset="1" stopColor="#bf5420"/></linearGradient></defs><path d="M2 5Q9 2 16 6L46 13L15 19Q6 23 2 18Z" fill={`url(#${uid})`} stroke="#a65a2b" strokeWidth="1"/><path d="M11 5L10 9M18 14L17 19M27 7L25 10M34 14L32 17" stroke="#bc5c25" strokeWidth="1" strokeLinecap="round"/><path d="M4 6L1 3M3 10L0 8" stroke="#73934f" strokeWidth="1.3"/></svg>;
  if(kind==="hat")return <svg viewBox="0 0 54 42" aria-hidden="true" className={styles.partSvg}><defs><linearGradient id={uid}><stop stopColor="#1b2930"/><stop offset=".45" stopColor="#435662"/><stop offset="1" stopColor="#111a20"/></linearGradient></defs><path d="M15 3Q27 0 39 3L42 30H12Z" fill={`url(#${uid})`}/><path d="M13 24H41L42 30H12Z" fill="#a6484f"/><ellipse cx="27" cy="32" rx="25" ry="6" fill="#24333b"/><ellipse cx="27" cy="30" rx="25" ry="4" fill="#56636c"/><path d="M16 4L14 23" stroke="#8195a0" opacity=".5"/></svg>;
  if(kind==="scarf")return <svg viewBox="0 0 65 46" aria-hidden="true" className={styles.partSvg}><defs><linearGradient id={uid}><stop stopColor="#e77d82"/><stop offset=".55" stopColor="#a62f45"/><stop offset="1" stopColor="#672337"/></linearGradient></defs><path d="M5 5Q31 12 59 5L61 17Q32 27 4 17Z" fill={`url(#${uid})`} stroke="#6e2738" strokeWidth=".8"/><path d="M37 15L48 43L57 39L47 13Z" fill={`url(#${uid})`}/><path d="M42 24L51 22M45 32L54 30M45 40L53 37M12 10L14 20M20 12L21 21M51 10L52 19" stroke="#ffb6b1" strokeWidth="1.2" opacity=".6"/></svg>;
  return <svg viewBox="0 0 25 25" aria-hidden="true" className={styles.partSvg}><defs><radialGradient id={uid} cx=".3" cy=".23" r=".8"><stop stopColor="#77838b"/><stop offset=".34" stopColor="#364047"/><stop offset="1" stopColor="#101a1e"/></radialGradient></defs><path d="M4 8L9 3L17 4L22 10L21 18L14 22L5 18L2 13Z" fill={`url(#${uid})`} stroke="#26363e" strokeWidth="1"/><path d="M7 8L11 5L14 5" stroke="#a1b0b4" strokeWidth="1.4" strokeLinecap="round"/></svg>;
}
function loosePoint(model:SnowmanModel,p:SnowPart,at:SurfacePoint){
  const index=model.parts.findIndex(q=>q.kind===p.kind),rightSpace=typeof window!=="undefined"?window.innerWidth-at.x:150,leftSpace=at.x;
  const side=leftSpace<92?1:rightSpace<92?-1:index%2?1:-1;
  const lane=Math.floor(index/2),base=model.radii[0],x=side*(base+22+lane*24),y=-Math.max(9,partSize(p.kind)*.18);
  return {x,y,angle:partIsBranch(p.kind)?side===1?-.45:Math.PI+.45:0};
}
function localPart(model:SnowmanModel,p:SnowPart,at:SurfacePoint){
  if(p.ball===null)return loosePoint(model,p,at);
  const c=circles(model.radii)[p.ball];return {x:c.x+p.x*c.r,y:c.y+p.y*c.r,angle:p.angle};
}
/** Every interactive affordance is a small actual snow object. Empty
 * space and the scenery remain pointer transparent, preserving scroll. */
export function SnowmanWorld({models,locate,surface,update,remove,status,armed,placeOn,animated}:Props){
  const drag=useRef<Drag|null>(null),ghost=useRef<HTMLDivElement>(null),preview=useRef<HTMLDivElement>(null),entityRefs=useRef(new Map<string,HTMLDivElement>()),suppress=useRef(0);
  const [grab,setGrab]=useState<Drag|null>(null),[selected,setSelected]=useState<string|null>(null);
  const modelBy=(id:string)=>models.find(m=>m.id===id);
  function start(e:ReactPointerEvent<HTMLButtonElement>,id:string,kind:Drag["kind"]){
    if(e.button!==0||drag.current)return;e.stopPropagation();suppress.current=0;
    const m=modelBy(id),at=m?locate(m):null,p=m?.parts.find(p=>p.kind===kind);
    if(!m||!at)return;
    const pt=p?localPart(m,p,at):{x:0,y:0,angle:0};
    // Preserve the exact point grabbed, including on a long branch. The same
    // root coordinates drive both the live ghost and the final attachment.
    const d:Drag={id,kind,pointer:e.pointerId,x:e.clientX,y:e.clientY,
      offsetX:at.x+pt.x-e.clientX,offsetY:at.y+pt.y-e.clientY,
      rootX:at.x+pt.x,rootY:at.y+pt.y,angle:pt.angle,root:p&&partIsBranch(p.kind)&&p.ball!==null?"14%":"50%",moved:false};
    drag.current=d;setGrab({...d});e.currentTarget.setPointerCapture(e.pointerId);
  }
  function showPreview(d:Drag,x:number,y:number){
    if(d.kind==="body")return;
    const m=modelBy(d.id),at=m?locate(m):null;
    const g=ghost.current,pr=preview.current;
    if(g){g.style.visibility="visible";g.style.left=x+"px";g.style.top=y+"px";
      g.style.setProperty("--part-angle",d.angle+"rad");}
    if(!pr||!m||!at)return;
    const snapped=snapSnowPart(m,d.kind,x-at.x,y-at.y);
    if(!snapped){pr.style.visibility="hidden";return;}
    const pt=localPart(m,snapped,at);
    pr.style.visibility="visible";pr.style.left=(at.x+pt.x)+"px";pr.style.top=(at.y+pt.y)+"px";
    pr.style.setProperty("--part-angle",pt.angle+"rad");
  }
  function move(e:ReactPointerEvent<HTMLButtonElement>){
    const d=drag.current;if(!d||e.pointerId!==d.pointer)return;
    const dx=e.clientX-d.x,dy=e.clientY-d.y;
    if(!d.moved&&Math.hypot(dx,dy)<4)return;
    if(!d.moved){d.moved=true;setGrab({...d});}
    if(d.kind==="body")entityRefs.current.get(d.id)?.style.setProperty("transform",`translate3d(${dx}px,${dy}px,0)`);
    else{
      showPreview(d,e.clientX+d.offsetX,e.clientY+d.offsetY);
      ghost.current?.style.setProperty("--twig-flex",Math.max(-28,Math.min(34,dx*.11+dy*.08))+"deg");
    }
    e.stopPropagation();
  }
  function pressPart(m:SnowmanModel,kind:PartKind){
    const p=m.parts.find(q=>q.kind===kind);if(!p)return;
    if(p.ball===null){update(m.id,attachDefault(m,kind));status(partNames[kind]+" encaixado. Arraste para qualquer ponto do boneco.");}
    else if(partIsBranch(kind)){update(m.id,{...m,parts:m.parts.map(q=>q.kind===kind?{...q,grip:q.grip===0?22:0}:q)});status("Dedos do galho articulados.");}
    else {setSelected(m.id);status("Arraste a peça para reposicionar.");}
  }
  function finish(e:ReactPointerEvent<HTMLButtonElement>,cancel=false){
    const d=drag.current;if(!d||d.pointer!==e.pointerId)return;drag.current=null;setGrab(null);e.stopPropagation();
    if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
    const m=modelBy(d.id),at=m?locate(m):null;if(d.kind==="body")entityRefs.current.get(d.id)?.style.removeProperty("transform");
    if(!m||!at||cancel)return;
    suppress.current=performance.now()+280;
    if(!d.moved){
      if(d.kind==="body"){if(armed)placeOn(m.id);else setSelected(v=>v===m.id?null:m.id);}
      else pressPart(m,d.kind);return;
    }
    if(d.kind==="body"){
      const point=surface?.hit(e.clientX+d.offsetX,e.clientY+d.offsetY,24)??surface?.hit(e.clientX,e.clientY,17);
      if(point){update(m.id,{...m,anchor:point.anchor});status("Boneco reposicionado sobre uma superfície.");}
      else status("Solte o boneco acima de uma superfície de verdade.");return;
    }
    const snapped=snapSnowPart(m,d.kind,e.clientX+d.offsetX-at.x,e.clientY+d.offsetY-at.y);
    if(snapped){
      update(m.id,{...m,parts:m.parts.map(p=>p.kind===d.kind?snapped:p)});status(partNames[d.kind]+" encaixado na neve.");
    }else status("A peça permanece onde estava.");
  }
  function key(e:KeyboardEvent<HTMLButtonElement>,m:SnowmanModel,kind:PartKind|"body"){
    const deltas:Record<string,[number,number]>={ArrowLeft:[-.13,0],ArrowRight:[.13,0],ArrowUp:[0,-.13],ArrowDown:[0,.13]};
    const d=deltas[e.key];if(!d)return;e.preventDefault();e.stopPropagation();
    if(kind==="body"){
      const point=surface?.step(m.anchor,d[0]!==0?Math.sign(d[0]):Math.sign(d[1]));if(point)update(m.id,{...m,anchor:point.anchor});
    }else update(m.id,movePartByKey(m,kind,d[0],d[1]));
  }
  const click=(m:SnowmanModel,kind:PartKind|"body")=>{
    if(suppress.current>performance.now()){suppress.current=0;return;}
    if(kind==="body"){if(armed)placeOn(m.id);else setSelected(v=>v===m.id?null:m.id);}else pressPart(m,kind);
  };
  return <div className={styles.world} data-snow-armed={armed?"true":"false"} aria-label="Bonecos de neve na página">
    {models.map(m=>{const at=locate(m);if(!at)return null;const stacks=circles(m.radii),r=m.radii[0];
      return <div key={m.id} className={styles.worldMan} data-snowman-id={m.id} data-snowball-count={m.radii.length}
        ref={el=>{if(el)entityRefs.current.set(m.id,el);else entityRefs.current.delete(m.id);}}
        style={{left:at.x,top:at.y}} aria-label={"Boneco com "+m.radii.length+" bola(s)"}>
        <span className={styles.snowShadow} style={{width:r*2.3,left:-r*1.15}} aria-hidden="true"/>
        {stacks.map((c,i)=><button key={i} type="button" className={styles.worldBall+(armed?" "+styles.ballReady:"")}
          aria-label={armed?"Adicionar bola ao boneco":"Mover boneco; setas para reposicionar"} data-snow-radius={c.r}
          style={{left:c.x-c.r,top:c.y-c.r,width:2*c.r,height:2*c.r,"--ball-delay":i*.10+"s"} as CSSProperties}
          onPointerDown={e=>start(e,m.id,"body")} onPointerMove={move} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>finish(e,true)}
          onKeyDown={e=>key(e,m,"body")} onClick={()=>click(m,"body")} />)}
        {m.parts.map(p=>{
          const pt=localPart(m,p,at),loose=p.ball===null,size=partSize(p.kind),branch=partIsBranch(p.kind),active=grab?.id===m.id&&grab.kind===p.kind;
          return <button type="button" key={p.kind} className={styles.worldPart+(loose?" "+styles.loosePart:"")+(active?" "+styles.partGrab:"")}
            data-snow-part={p.kind} data-part-ball={p.ball??"loose"} data-branch-grip={partIsBranch(p.kind)?p.grip:undefined} data-attached={!loose} disabled={armed} aria-label={partNames[p.kind]+(loose?"; arraste ou pressione Enter para encaixar":"; arraste ou use setas para reposicionar")}
            title={partNames[p.kind]} style={{left:pt.x,top:pt.y,width:Math.max(26,size),height:Math.max(26,size*.63),"--part-size":size+"px","--part-angle":pt.angle+"rad","--part-delay":animated?partDelay(p.kind)+"ms":"0ms","--part-root":branch&&!loose?"14%":"50%"} as CSSProperties}
            onPointerDown={e=>start(e,m.id,p.kind)} onPointerMove={move} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>finish(e,true)} onKeyDown={e=>key(e,m,p.kind)} onClick={()=>click(m,p.kind)}>
            <PartArt kind={p.kind} id={m.id+p.kind} grip={p.grip}/>
          </button>;
        })}
        {!armed&&<button type="button" className={styles.moveMan} aria-label="Arrastar boneco; setas para reposicionar" style={{left:-r-13,top:-r-9}}
          onPointerDown={e=>start(e,m.id,"body")} onPointerMove={move} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>finish(e,true)}
          onKeyDown={e=>key(e,m,"body")} onClick={()=>click(m,"body")}>
          <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1V15M1 8H15M5 4L8 1L11 4M5 12L8 15L11 12M4 5L1 8L4 11M12 5L15 8L12 11" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.1"/></svg>
        </button>}
        {selected===m.id&&!armed&&<button type="button" className={styles.removeMan} aria-label="Remover boneco" onClick={()=>{remove(m.id);setSelected(null);status("Boneco removido.");}}>×</button>}
      </div>;})}
    {grab&&grab.kind!=="body"&&<>
      <div ref={ghost} aria-hidden="true" className={styles.partDragVisual}
        style={{left:grab.rootX,top:grab.rootY,"--part-size":partSize(grab.kind)+"px",
          "--part-angle":grab.angle+"rad","--part-root":grab.root,visibility:"hidden"} as CSSProperties}>
        <PartArt kind={grab.kind} id="drag" grip={10}/>
      </div>
      <div ref={preview} aria-hidden="true" className={styles.partDragVisual+" "+styles.partSnapPreview}
        style={{left:grab.rootX,top:grab.rootY,"--part-size":partSize(grab.kind)+"px",
          "--part-angle":grab.angle+"rad","--part-root":partIsBranch(grab.kind)?"14%":"50%",visibility:"hidden"} as CSSProperties}>
        <PartArt kind={grab.kind} id="snap-preview" grip={10}/>
      </div>
    </>}
  </div>;
}
