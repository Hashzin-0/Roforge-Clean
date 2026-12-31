"use client";
import {lazy,Suspense,useCallback,useEffect,useRef,useState} from "react";
import {SnowmanWorld} from "./snowman-world";
import {createSnowmanFollow,type SnowFollow} from "./snowman-follow";
import {appendSnowball,makeSnowman,hitSnowman,type SnowmanModel,type SnowAnchor,type SurfacePoint} from "./snowman-model";
import {createSnowSurfaceEngine,createSnowSurfaceStore,type SnowEngine} from "./snow-surface-engine";
import {SnowRolling,LooseSnowballs,rollingRadius,type LooseSnowball} from "./snow-rolling";
export {depositSnow,gatherSnow} from "./snow-surface-engine";
import styles from "./christmas-scene.module.css";
const ChristmasTree=lazy(()=>import("./christmas-tree-3d").then(m=>({default:m.ChristmasTree})));
export type ChristmasSceneProps={animated?:boolean;interactive?:boolean};
export function ChristmasScene({animated=true,interactive=true}:ChristmasSceneProps){
 const host=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),engine=useRef<SnowEngine|null>(null);
 const store=useRef(createSnowSurfaceStore()),follower=useRef<SnowFollow|null>(null),tree=useRef<HTMLDivElement>(null);
 const modelsRef=useRef<SnowmanModel[]>([]),ballsRef=useRef<LooseSnowball[]>([]),serial=useRef(0);
 const armedRef=useRef(0),manual=useRef(false);
 const [models,setModels]=useState<SnowmanModel[]>([]),[balls,setBalls]=useState<LooseSnowball[]>([]);
 const [armed,setArmedState]=useState(0),[open,setOpen]=useState(false),[paused,setPaused]=useState(false);
 const [reduced,setReduced]=useState(false),[announcement,setAnnouncement]=useState(""),[,setGeometry]=useState(0);
 const allowMotion=animated&&!reduced;
 const setArmed=useCallback((v:number)=>{armedRef.current=v;setArmedState(v);},[]);
 const changeModels=useCallback((v:SnowmanModel[])=>{modelsRef.current=v;setModels(v);},[]);
 const changeBalls=useCallback((v:LooseSnowball[])=>{ballsRef.current=v;setBalls(v);},[]);
 const surface=useCallback(()=>engine.current,[]);
 const blocked=useCallback(()=>armedRef.current>0||manual.current,[]);
 const onHold=useCallback((held:boolean)=>{manual.current=held;},[]);
 const locate=useCallback((m:{anchor:SnowAnchor})=>engine.current?.resolve(m.anchor)??null,[]);
 const updateModel=useCallback((id:string,next:SnowmanModel)=>changeModels(modelsRef.current.map(m=>m.id===id?next:m)),[changeModels]);
 const install=useCallback((target:{model?:SnowmanModel;surface?:SurfacePoint},mass:number)=>{
  if(mass<=0)return false;
  if(target.model){
   const next=appendSnowball(target.model,mass);if(next===target.model)return false;
   updateModel(next.id,next);setAnnouncement(next.radii.length===2?"Duas bolas! Galhos, olhos e cenoura liberados.":"Três bolas! Chapéu e cachecol liberados.");return true;
  }
  if(target.surface){
   if(modelsRef.current.length>=24){setAnnouncement("Limite de 24 bonecos atingido.");return false;}
   changeModels([...modelsRef.current,makeSnowman("man"+(++serial.current),target.surface.anchor,mass)]);
   setAnnouncement("Base do boneco colocada.");return true;
  }return false;
 },[changeModels,updateModel]);
 const chooseModel=useCallback((x:number,y:number)=>{
  for(const model of [...modelsRef.current].reverse()){
   const at=locate(model);if(at&&hitSnowman(model,x-at.x,y-at.y,12))return model;
  }return null;
 },[locate]);
 const drop=useCallback((mass:number,x:number,y:number,fallback:SnowAnchor,id?:string)=>{
  const api=engine.current;if(!api||mass<=0)return;
  const removeSource=()=>{if(id)changeBalls(ballsRef.current.filter(b=>b.id!==id));};
  const model=chooseModel(x,y);
  if(model&&install({model},mass)){removeSource();return;}
  const other=ballsRef.current.find(b=>{if(b.id===id)return false;const at=locate(b);return !!at&&Math.hypot(x-at.x,y-(at.y-rollingRadius(b.mass)))<=rollingRadius(b.mass)+12;});
  if(other&&modelsRef.current.length<24){
   const base=makeSnowman("man"+(++serial.current),other.anchor,Math.max(other.mass,mass));
   changeModels([...modelsRef.current,appendSnowball(base,Math.min(other.mass,mass))]);
   changeBalls(ballsRef.current.filter(b=>b.id!==other.id&&b.id!==id));
   setAnnouncement("Duas bolas unidas. Galhos, olhos e cenoura liberados.");return;
  }
  const anchor=api.hit(x,y,32)?.anchor??fallback;
  if(id){changeBalls(ballsRef.current.map(b=>b.id===id?{...b,anchor,mass}:b));}
  else if(ballsRef.current.length<48)changeBalls([...ballsRef.current,{id:"ball"+(++serial.current),anchor,mass}]);
  setAnnouncement("Bola de neve colocada. Arraste para juntar ou aumentar.");
 },[changeBalls,changeModels,chooseModel,install,locate]);
 useEffect(()=>{
  const media=matchMedia("(prefers-reduced-motion: reduce)"),sync=()=>setReduced(media.matches);
  sync();media.addEventListener("change",sync);return()=>media.removeEventListener("change",sync);
 },[]);
 useEffect(()=>{
  if(!canvas.current||!host.current)return;
  const runtime=createSnowSurfaceEngine(canvas.current,host.current,allowMotion,interactive,store.current,()=>{
   if(modelsRef.current.length||ballsRef.current.length)setGeometry(v=>v+1);
   follower.current?.geometryChanged();
   if(engine.current){
    const kept=modelsRef.current.filter(m=>engine.current!.exists(m.anchor));
    if(kept.length!==modelsRef.current.length)changeModels(kept);
   }
  });
  engine.current=runtime?.api??null;return()=>{runtime?.dispose();engine.current=null;};
 },[allowMotion,interactive,changeModels]);
 useEffect(()=>{
  if(!host.current||!interactive||!allowMotion)return;
  const follow=createSnowmanFollow({host:host.current,surface,models:()=>modelsRef.current,
   blocked:()=>blocked(),commit:anchors=>changeModels(modelsRef.current.map(m=>{
    const a=anchors.get(m.id);return a?{...m,anchor:a}:m;
   }))});
  follower.current=follow;return()=>{follow.dispose();follower.current=null;};
 },[interactive,allowMotion,surface,blocked,changeModels]);
 useEffect(()=>engine.current?.setPaused(paused),[paused]);
 // Reposition existing world objects directly; no React render per animation
 // frame. The follower owns transforms while a snowman is walking.
 useEffect(()=>{
  if(!models.length&&!balls.length)return;
  let raf=0;
  const tick=()=>{
   const root=host.current,api=engine.current;if(root&&api){
    for(const m of modelsRef.current){
     const at=api.resolve(m.anchor),el=root.querySelector<HTMLElement>('[data-snowman-id="'+m.id+'"]');
     if(at&&el&&!el.hasAttribute("data-snow-following")){el.style.left=at.x+"px";el.style.top=at.y+"px";}
    }
    for(const b of ballsRef.current){
     const at=api.resolve(b.anchor),el=root.querySelector<HTMLElement>('[data-loose-snowball-id="'+b.id+'"]');
     if(at&&el&&!el.dataset.dragging){el.style.left=at.x+"px";el.style.top=at.y+"px";}
    }
   }raf=requestAnimationFrame(tick);
  };raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf);
 },[models.length,balls.length]);
 const placeOn=useCallback((id:string)=>{
  const m=modelsRef.current.find(v=>v.id===id);
  if(m&&armedRef.current&&install({model:m},armedRef.current))setArmed(0);
 },[install,setArmed]);
 // Keyboard alternative: choose a real snow deposit, then a real surface.
 const collectAt=()=>{
  const api=engine.current;if(!api)return;
  // Some short glyphs have no collectible snow at their midpoint. Try the
  // next visible deposit rather than silently leaving the control inert.
  for(const p of api.targets()){
   const hit=api.snowHit(p.x,p.y,16),mass=hit?api.collect(hit.key,hit.index):0;
   if(mass>0){setArmed(armedRef.current+mass);setOpen(false);setAnnouncement("Neve recolhida. Escolha uma superfície.");return;}
  }
  setAnnouncement("Ainda não há neve suficiente para recolher.");
 };
 useEffect(()=>{
  if(!interactive||!armed)return;
  let down:{x:number;y:number;id:number}|null=null,blockUntil=0;
  const a=(e:PointerEvent)=>{if(e.button===0&&!host.current?.contains(e.target as Node))down={x:e.clientX,y:e.clientY,id:e.pointerId};};
  const b=(e:PointerEvent)=>{
   if(!down||down.id!==e.pointerId)return;const p=down;down=null;
   if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>8)return;
   const model=chooseModel(e.clientX,e.clientY),point=engine.current?.hit(e.clientX,e.clientY,22);
   if(install(model?{model}:point?{surface:point}:{},armedRef.current)){
    setArmed(0);blockUntil=performance.now()+400;e.preventDefault();e.stopPropagation();
   }
  };
  const click=(e:MouseEvent)=>{if(performance.now()<blockUntil){e.preventDefault();e.stopImmediatePropagation();blockUntil=0;}};
  const key=(e:KeyboardEvent)=>{if(e.key==="Escape"){setArmed(0);setAnnouncement("Colocação cancelada.");}};
  window.addEventListener("pointerdown",a,true);window.addEventListener("pointerup",b,true);window.addEventListener("click",click,true);window.addEventListener("keydown",key);
  return()=>{window.removeEventListener("pointerdown",a,true);window.removeEventListener("pointerup",b,true);window.removeEventListener("click",click,true);window.removeEventListener("keydown",key);};
 },[interactive,armed,chooseModel,install,setArmed]);
 const shakeTree=()=>{if(!tree.current)return;const r=tree.current.getBoundingClientRect();engine.current?.shake(r.left+r.width*.5,r.top+r.height*.34);setAnnouncement("Neve solta dos ramos.");};
 const targets=armed?engine.current?.targets()??[]:[];
 return <div className={styles.scene} ref={host} data-christmas-scene="" data-christmas-motion={allowMotion?"on":"off"}>
  <canvas ref={canvas} className={styles.canvas} aria-hidden="true"/>
  {interactive&&<>
   <SnowRolling surface={surface} blocked={blocked} drop={drop} onHold={onHold}/>
   <LooseSnowballs balls={balls} locate={anchor=>engine.current?.resolve(anchor)??null} surface={surface} blocked={blocked} drop={drop}/>
   <SnowmanWorld models={models} locate={locate} surface={engine.current} update={updateModel}
    remove={id=>changeModels(modelsRef.current.filter(m=>m.id!==id))} status={setAnnouncement}
    armed={armed>0} placeOn={placeOn} animated={allowMotion}/>
   {armed>0&&<div className={styles.placement} aria-label="Bola de neve pronta">
    <span className={styles.snowball} aria-hidden="true"/>
    <span><strong>Neve pronta</strong><small>Escolha onde colocar.</small></span>
    <label className={styles.placementPick}><span className={styles.srOnly}>Escolher superfície</span>
     <select value="" aria-label="Colocar bola em superfície" onChange={e=>{
      const v=e.target.value;if(v.startsWith("man:"))placeOn(v.slice(4));
      else{const p=targets[Number(v)];if(p&&install({surface:p},armedRef.current))setArmed(0);}
     }}><option value="">Escolher local</option>
      {models.filter(m=>m.radii.length<3&&locate(m)).map(m=><option key={m.id} value={"man:"+m.id}>Adicionar ao boneco ({m.radii.length} bolas)</option>)}
      {targets.map((p,i)=><option key={p.anchor.key+":"+i} value={i}>{p.label||"Superfície"} ({i+1})</option>)}
     </select></label>
    <button type="button" className={styles.cancelBuild} onClick={()=>setArmed(0)} aria-label="Cancelar colocação">×</button>
   </div>}
   <aside className={styles.station} aria-label="Interações de Natal">
    <button type="button" className={styles.stationToggle} aria-expanded={open} aria-controls="rf-xmas-station-panel" onClick={()=>setOpen(v=>!v)}>
     <svg viewBox="0 0 32 32" className={styles.toggleTree} aria-hidden="true"><path d="M16 2L6 15H11L3 24H14V29H18V24H29L21 15H26Z" fill="#6da67c" stroke="#abd1a7" strokeWidth=".8"/><path d="M16 2L18 7H14Z" fill="#ffda8e"/><path d="M7 20L25 17" stroke="#e5c579" strokeWidth="1.2"/></svg>
     <span>Natal<small>{models.length} boneco{models.length!==1?"s":""}</small></span><span className={styles.toggleChevron}>{open?"−":"+"}</span>
    </button>
    {open&&<div id="rf-xmas-station-panel" className={styles.panel}>
     <div className={styles.panelHead}><strong>Pequeno Natal</strong>{allowMotion&&<button className={styles.pause} type="button" onClick={()=>setPaused(v=>!v)} aria-pressed={paused}>{paused?"Retomar neve":"Pausar neve"}</button>}</div>
     <div className={styles.treeFull} ref={tree}><Suspense fallback={<p className={styles.instructions}>Carregando árvore...</p>}><ChristmasTree animated={allowMotion} onShake={shakeTree}/></Suspense></div>
     <button type="button" className={styles.shake} onClick={collectAt}>Recolher neve pelo teclado</button>
     <p className={styles.instructions}>Segure uma linha de neve e arraste para enrolar uma bola. Arraste as bolas juntas para montar o boneco; depois encaixe os acessórios.</p>
    </div>}
   </aside>
  </>}
  <span className={styles.srOnly} role="status" aria-live="polite">{announcement}</span>
 </div>;
}
