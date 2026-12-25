"use client";
import {useRef,useState,useLayoutEffect,type CSSProperties,type PointerEvent} from "react";

import {ElasticLabel} from "@/components/ui/elastic-label";
import {referenceFeedback,referenceMotion} from "@/lib/reference-feedback";

type Layer={key:string;text:string;x:number;y:number;scale:number;color?:string};
const initial:Layer[]=[
 {key:"ban",text:"Roforge Pass",x:0,y:0,scale:1},
 {key:"ttl",text:"Temporada de Fogo",x:0,y:0,scale:1},
 {key:"bdy",text:"Complete missões, suba de nível e desbloqueie recompensas.",x:0,y:0,scale:1},
 {key:"b1",text:"Jogar agora",x:0,y:0,scale:1},
 {key:"b2",text:"Ver prêmios",x:0,y:0,scale:1},
 {key:"ico",text:"★",x:0,y:0,scale:1}
];
const colors=["#ff6a1f","#ffc15a","#f1e9de","#8fb8c9","#b8a1eb","#1b1512"];
function ElasticSlider({value,onChange}:{value:number;onChange:(n:number)=>void}){
 const track=useRef<HTMLDivElement>(null),input=useRef<HTMLInputElement>(null);
 const spring=useRef({position:0,overflow:0,velocity:0,width:90,frame:0,dragging:false,last:0});
 function paint(){
  const s=spring.current,el=track.current;if(!el)return;
  const rail=el.querySelector<HTMLElement>(".elastic-rail")!,fill=el.querySelector<HTMLElement>(".elastic-fill")!,tip=el.querySelector<HTMLElement>(".elastic-tip-fill")!,thumb=el.querySelector<HTMLElement>(".elastic-thumb")!;
  const x=s.position+s.overflow;
  const left=Math.min(0,x),right=Math.max(s.width,x);
  rail.style.left=left+"px";rail.style.width=(right-left)+"px";
  // The normal fill never extends past the permitted range.
  fill.style.left="0px";fill.style.width=Math.max(0,Math.min(s.width,s.position,x))+"px";
  // Only a tiny separate highlight travels with the handle outside the range.
  const tipWidth=Math.min(4,Math.max(0,-x,x-s.width));
  tip.style.left=(x<0?x:x-tipWidth)+"px";
  tip.style.width=tipWidth+"px";
  thumb.style.left=x+"px";
  el.style.setProperty("--rubber-squash",String(Math.min(.2,Math.abs(s.overflow)/250)));
 }
 function animate(now:number){
  const s=spring.current,dt=Math.min(2,(now-(s.last||now-16))/16);s.last=now;
  s.velocity+=-s.overflow*.19*dt;s.velocity*=Math.pow(.72,dt);s.overflow+=s.velocity*dt;
  if(Math.abs(s.overflow)>.03||Math.abs(s.velocity)>.03){paint();s.frame=requestAnimationFrame(animate);}
  else {s.overflow=0;s.velocity=0;s.frame=0;s.last=0;paint();}
 }
 function move(x:number){
  const s=spring.current,b=track.current?.getBoundingClientRect();if(!b)return;
  s.width=Math.max(1,b.width);
  const raw=x-b.left,clamped=Math.max(0,Math.min(s.width,raw)),over=raw-clamped;
  s.position=clamped;
  // The reference's sigmoid limits the stretch while retaining its direction.
  s.overflow=50*Math.tanh(over/100);s.velocity=0;
  paint();onChange(Math.round(60+clamped/s.width*100));
 }
 function release(){
  const s=spring.current;if(!s.dragging)return;
  s.dragging=false;
  if(referenceMotion()&&Math.abs(s.overflow)>.03){s.last=0;s.frame=requestAnimationFrame(animate);}
  else {s.overflow=0;paint();}
 }
 useLayoutEffect(()=>{
  const s=spring.current,el=track.current;if(!el)return;
  const measure=()=>{s.width=Math.max(1,el.getBoundingClientRect().width);};
  measure();
  if(!s.dragging){s.position=(value-60)/100*s.width;paint();}
  const observer=new ResizeObserver(()=>{const fraction=s.position/s.width;measure();s.position=fraction*s.width;paint();});
  observer.observe(el);return()=>observer.disconnect();
 },[value]);
 useLayoutEffect(()=>()=>cancelAnimationFrame(spring.current.frame),[]);
 return <div className="elastic-slider">
  <div className="elastic-track" ref={track}><span className="elastic-rail"/><span className="elastic-fill"/><span className="elastic-tip-fill"/>
   <span className="elastic-thumb" aria-hidden="true"><svg viewBox="0 0 24 14" focusable="false"><path d="M12 1.5 23 12.5H1Z"/></svg></span>
  </div>
  <input ref={input} type="range" min="60" max="160" value={value} aria-label="Tamanho do elemento"
   onChange={e=>onChange(Number(e.target.value))} onBlur={release}/>
  <div className="elastic-hit" aria-hidden="true"
   onPointerDown={e=>{if(e.button!==0)return;const s=spring.current;cancelAnimationFrame(s.frame);s.frame=0;s.last=0;e.preventDefault();input.current?.focus({preventScroll:true});s.dragging=true;e.currentTarget.setPointerCapture(e.pointerId);move(e.clientX);}}
   onPointerMove={e=>{if(spring.current.dragging)move(e.clientX);}}
   onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}/>
 </div>;
}
export function ReferenceEditor({heading=false}:{heading?:boolean}){
 const [layers,setLayers]=useState(initial),[mode,setMode]=useState<"m2"|"m3"|"ml">("m2"),[selected,setSelected]=useState<string|null>(null),[editing,setEditing]=useState<string|null>(null);
 const [resetVersion,setResetVersion]=useState(0);
 const modeAnimation=useRef<Animation|null>(null);
 const layerAnimations=useRef<Animation[]>([]);
 const modeStart=useRef<{transform:string;depth:string}|null>(null);
 const pendingReset=useRef(false);
 const [modeVersion,setModeVersion]=useState(0);
 const previous=useRef<Map<string,DOMRect>|null>(null);
 const scrambles=useRef<Map<HTMLElement,()=>void>>(new Map());
 const panel=useRef<HTMLDivElement>(null),drag=useRef<{key:string;x:number;y:number;ox:number;oy:number}|null>(null);
 const update=(key:string,patch:Partial<Layer>)=>setLayers(old=>old.map(l=>l.key===key?{...l,...patch}:l));
 function down(e:PointerEvent<HTMLDivElement>,l:Layer){
  if(editing===l.key)return;
  scrambles.current.forEach(cancel=>cancel());scrambles.current.clear();
  referenceFeedback("select");
  const ring=document.createElement("span");ring.className="ring";e.currentTarget.appendChild(ring);setTimeout(()=>ring.remove(),900);
  setSelected(l.key);drag.current={key:l.key,x:e.clientX,y:e.clientY,ox:l.x,oy:l.y};e.currentTarget.setPointerCapture(e.pointerId);
  e.currentTarget.classList.add("dg");panel.current?.classList.add("drag");
 }
 function move(e:PointerEvent<HTMLDivElement>){
  const d=drag.current;if(!d||d.key!==e.currentTarget.dataset.k)return;
  update(d.key,{x:d.ox+e.clientX-d.x,y:d.oy+e.clientY-d.y});
  e.currentTarget.style.setProperty("--rfref-tilt",String(Math.max(-14,Math.min(14,e.movementX*.9))));
  if(referenceMotion()&&Math.random()<.3&&panel.current){
   const b=panel.current.getBoundingClientRect(),spark=document.createElement("i");spark.className="spk";
   spark.style.left=e.clientX-b.x+"px";spark.style.top=e.clientY-b.y+"px";panel.current.appendChild(spark);
   const anim=spark.animate([{opacity:1},{transform:`translate(${Math.random()*60-30}px,-45px) scale(0)`,opacity:0}],{duration:650,easing:"ease-out"});anim.onfinish=()=>spark.remove();
  }
 }
 function up(e:PointerEvent<HTMLDivElement>){
  drag.current=null;e.currentTarget.classList.remove("dg");panel.current?.classList.remove("drag");e.currentTarget.style.setProperty("--rfref-tilt","0");
  if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
 }
 function capture(){
  const el=panel.current;
  if(el)previous.current=new Map(Array.from(el.querySelectorAll<HTMLElement>(".el")).map(n=>[n.dataset.k!,n.getBoundingClientRect()]));
 }
 function startMode(next:"m2"|"m3"|"ml"){
  const el=panel.current;if(!el)return;
  const style=getComputedStyle(el);
  modeStart.current={transform:style.transform,depth:style.getPropertyValue("--rfref-zs").trim()||"0"};
  modeAnimation.current?.cancel();modeAnimation.current=null;layerAnimations.current.forEach(a=>a.cancel());layerAnimations.current=[];el.style.transition="";
  el.style.setProperty("--rfref-rx","0");el.style.setProperty("--rfref-ry","0");
  setMode(next);setModeVersion(v=>v+1);
 }
 function changeMode(next:"m2"|"m3"|"ml"){
  if(next===mode&&!modeAnimation.current)return;
  pendingReset.current=false;startMode(next);referenceFeedback("select");
 }
 function applyReset(){
  capture();scrambles.current.forEach(cancel=>cancel());scrambles.current.clear();
  setLayers(initial.map(l=>({...l})));setSelected(null);setEditing(null);setResetVersion(n=>n+1);
 }
 function reset(){
  referenceFeedback("reset");
  if(mode!=="m2"||modeAnimation.current){pendingReset.current=true;startMode("m2");}
  else applyReset();
 }
 useLayoutEffect(()=>{
  const el=panel.current,start=modeStart.current;if(!el||!start)return;
  modeStart.current=null;
  const finish=()=>{modeAnimation.current=null;if(pendingReset.current){pendingReset.current=false;applyReset();}};
  if(!referenceMotion()){finish();return;}
  const previousTransition=el.style.transition;el.style.transition="none";
  const target=getComputedStyle(el),endTransform=target.transform,endDepth=target.getPropertyValue("--rfref-zs").trim()||"0";
  const a=el.animate([
   {transform:start.transform,"--rfref-zs":start.depth},
   {transform:endTransform,"--rfref-zs":endDepth}
  ],{duration:750,easing:"cubic-bezier(.22,.7,.18,1)"});
  modeAnimation.current=a;
  const descending=Number(start.depth)>Number(endDepth);
  const settling=Array.from(el.querySelectorAll<HTMLElement>(".el")).map((node,i)=>node.animate(descending?[
   {translate:"0 0 0",offset:0,easing:"cubic-bezier(.2,.7,.3,1)"},
   {translate:"0 -30px 0",offset:.23,easing:"cubic-bezier(.55,.04,.9,.45)"},
   {translate:"0 9px 0",offset:.62,easing:"cubic-bezier(.2,.65,.35,1)"},
   {translate:"0 -10px 0",offset:.78},
   {translate:"0 4px 0",offset:.89},
   {translate:"0 -2px 0",offset:.96},
   {translate:"0 0 0",offset:1}
  ]:[
   {translate:"0 0 0px",offset:0},
   {translate:"0 0 14px",offset:.53},
   {translate:"0 0 -4px",offset:.81},
   {translate:"0 0 0px",offset:1}
  ],{duration:880,delay:i*18,easing:"linear"}));
  layerAnimations.current=settling;
  Promise.all([a,...settling].map(animation=>animation.finished)).then(()=>{
   if(modeAnimation.current!==a)return;
   el.style.transition=previousTransition;layerAnimations.current=[];finish();
  }).catch(()=>{});
 },[mode,modeVersion]);
 useLayoutEffect(()=>()=>{modeAnimation.current?.cancel();layerAnimations.current.forEach(a=>a.cancel());},[]);
 useLayoutEffect(()=>{
  const el=panel.current,old=previous.current;if(!el||!old)return;
  previous.current=null;if(!referenceMotion())return;
  const animations:Animation[]=[];
  el.querySelectorAll<HTMLElement>(".el").forEach((n,i)=>{
   const before=old.get(n.dataset.k!),after=n.getBoundingClientRect();if(!before||!after.width||!after.height)return;
   const dx=before.x+before.width/2-after.x-after.width/2,dy=before.y+before.height/2-after.y-after.height/2;
   const sx=before.width/after.width,sy=before.height/after.height;
   animations.push(n.animate([
    {translate:dx+"px "+dy+"px",scale:sx+" "+sy,offset:0},
    {translate:(-dx*.05)+"px "+(-dy*.05-9)+"px",scale:"1.03 1.03",offset:.58},
    {translate:"0 5px",scale:"1.01 1.01",offset:.76},
    {translate:"0 -2px",scale:".995 .995",offset:.9},
    {translate:"0 0",scale:"1 1",offset:1}
   ],{duration:980,delay:i*54,easing:"cubic-bezier(.2,.75,.25,1)"}));
   const label=n.querySelector<HTMLElement>(".layer-label");if(!label)return;
   const text=label.textContent??"",chars="█▓▒░#%&@*",start=performance.now()+i*54+78;
   let frame=0;
   const restore=()=>{cancelAnimationFrame(frame);label.textContent=text;scrambles.current.delete(label);};
   const scramble=(now:number)=>{
    const t=Math.max(0,Math.min(1,(now-start)/560));
    if(t>=1){restore();return;}
    label.textContent=Array.from(text,(c,k)=>c===" "||k<text.length*t?c:chars[Math.floor(Math.random()*chars.length)]).join("");
    frame=requestAnimationFrame(scramble);
   };
   scrambles.current.set(label,restore);frame=requestAnimationFrame(scramble);
  });
  return()=>{animations.forEach(a=>a.cancel());scrambles.current.forEach(cancel=>cancel());scrambles.current.clear();};
 },[resetVersion]);
 return <>
  <div className={heading?"editor-heading":"editor-controls"}>
  {heading&&<h2 className="rv">Mexa na <em><ElasticLabel heading ambient>Forja.</ElasticLabel></em></h2>}
  <div className="bar" id="ed">
   <div className="mode-controls">{(["m2","m3","ml"] as const).map((m,i)=><button type="button" key={m} className={mode===m?"on":""} aria-pressed={mode===m} onClick={()=>changeMode(m)}>{["2D","3D","Camadas"][i]}</button>)}
   <button className="reset-control" type="button" onClick={reset}>Resetar</button></div>
   <span className="sp"/><span className="sw">{colors.map(c=><button key={c} type="button" aria-label={"Cor "+c} style={{"--rfref-c":c} as CSSProperties} onClick={()=>{if(selected){update(selected,{color:c});referenceFeedback("paint");const n=panel.current?.querySelector<HTMLElement>('[data-k="'+selected+'"]');n?.animate([{filter:"brightness(2.2) saturate(1.6)"},{filter:"none"}],{duration:900,easing:"ease-out"});}}}/>)}</span>
   <ElasticSlider value={Math.round((layers.find(l=>l.key===selected)?.scale??1)*100)} onChange={n=>{const key=selected??"ttl";if(!selected)setSelected(key);update(key,{scale:n/100});}}/>
  </div>
  </div>
  <div className="stg" onPointerMove={e=>{
   if(drag.current||modeAnimation.current||!panel.current)return;const b=e.currentTarget.getBoundingClientRect();
   panel.current.style.setProperty("--rfref-rx",String((e.clientX-b.left)/b.width*26-13));
   panel.current.style.setProperty("--rfref-ry",String(-((e.clientY-b.top)/b.height-.5)*20));
  }} onPointerLeave={()=>{panel.current?.style.setProperty("--rfref-rx","0");panel.current?.style.setProperty("--rfref-ry","0");}}>
   <div ref={panel} className={"pnl "+(mode==="m2"?"":mode)}>
    {resetVersion>0&&<span key={"panel-scan-"+resetVersion} className="reset-surface panel-scan" aria-hidden="true"><i/></span>}
    {layers.map((l,i)=><div key={l.key} data-k={l.key} tabIndex={0} className={`el ${l.key} ${selected===l.key?"sel":""}`}
     contentEditable={editing===l.key} suppressContentEditableWarning
     style={{"--rfref-x":l.x+"px","--rfref-y":l.y+"px","--rfref-sc":l.scale,...(l.color?(["ttl","bdy","ico"].includes(l.key)?{color:l.color}:{background:l.color}):{})} as unknown as CSSProperties}
     onPointerDown={e=>down(e,l)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
     onFocus={()=>setSelected(l.key)} onDoubleClick={e=>{setEditing(l.key);e.currentTarget.focus();}}
     onBlur={e=>{if(editing===l.key){update(l.key,{text:e.currentTarget.textContent??""});setEditing(null);}}}
     onKeyDown={e=>{if(e.key==="Enter"&&editing!==l.key){e.preventDefault();setEditing(l.key);}else if(e.key==="Escape")e.currentTarget.blur();}}>
     {resetVersion>0&&(["ban","b1","b2","ico"].includes(l.key))&&<span key={"surface-"+resetVersion} className="reset-surface layer-scan" style={{"--scan-delay":(160+i*85)+"ms"} as CSSProperties} aria-hidden="true"><i/></span>}
     <span className={"layer-label"+(resetVersion>0&&["ttl","bdy"].includes(l.key)?" glyph-scan":"")} key={"label-"+resetVersion} data-text={l.text} style={{"--scan-delay":(160+i*85)+"ms"} as CSSProperties}>{l.text}</span>
    </div>)}
   </div>
  </div>
  <p className="cap">Clique para selecionar, arraste para mover, toque duas vezes para editar o texto. Troque a cor e o tamanho acima.</p>
 </>;
}
