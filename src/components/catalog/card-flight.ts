/** A single timeline owns the moving faces; live layouts are never resized. */
export function cardFlight(source:HTMLElement,panel:HTMLElement,reverse:boolean,done:()=>void):()=>void {
 const lock=(el:HTMLElement)=>{el.dataset.flight="true";el.dispatchEvent(new Event("rf-flight-lock"));};
 const unlock=(el:HTMLElement)=>{delete el.dataset.flight;};
 lock(source);lock(panel);
 source.getAnimations().forEach(a=>a.cancel());
 const a=source.getBoundingClientRect(),b=panel.getBoundingClientRect();
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.dataset.motion==="off";
 if(reduced||!a.width||!b.width||!a.height||!b.height){
  unlock(source);unlock(panel);done();return()=>{};
 }
 const host=document.createElement("div");host.className="preview-flight";
 const accent=getComputedStyle(panel).getPropertyValue("--rfref-acc");
 if(accent)host.style.setProperty("--rfref-acc",accent);
 Object.assign(host.style,{left:b.left+"px",top:b.top+"px",width:b.width+"px",height:b.height+"px"});
 host.inert=true;host.setAttribute("aria-hidden","true");
 const front=document.createElement("div");front.className="rf-catalog-reference preview-flight-front";
 const copy=source.cloneNode(true) as HTMLElement;delete copy.dataset.flight;
 copy.style.removeProperty("visibility");
 Object.assign(copy.style,{position:"absolute",left:"0",top:"0",width:a.width+"px",height:a.height+"px",margin:"0",transformOrigin:"top left",transform:`scale(${b.width/a.width},${b.height/a.height})`});
 front.appendChild(copy);
 const back=document.createElement("div");back.className="rf-catalog-reference preview-flight-back";
 const face=panel.cloneNode(true) as HTMLElement;
 Object.assign(face.style,{width:b.width+"px",height:b.height+"px",boxSizing:"border-box",maxHeight:"none",margin:"0",transform:"none",opacity:"1"});
 back.appendChild(face);host.append(front,back);document.body.appendChild(host);
 const sourceVisibility=source.style.visibility,panelVisibility=panel.style.visibility;
 source.style.visibility="hidden";panel.style.visibility="hidden";
 const dx=a.left+a.width/2-b.left-b.width/2,dy=a.top+a.height/2-b.top-b.height/2;
 const transform=(x:number,y:number,angle:number,sx:number,sy:number)=>`translate(${x}px,${y}px) perspective(1400px) rotateY(${angle}deg) scale(${sx},${sy})`;
 const motion=host.animate([
  {transform:transform(dx,dy,0,a.width/b.width,a.height/b.height)},
  {transform:transform(dx*.48,dy*.48-12,90,(1+a.width/b.width)/2,(1+a.height/b.height)/2),offset:.52},
  {transform:transform(0,0,180,1,1)}
 ],{duration:800,easing:"cubic-bezier(.22,.68,.22,1)",direction:reverse?"reverse":"normal",fill:"both"});
 // Nested 3D contexts can paint the wrong backface on mobile. Give each
 // snapshot an explicit visibility window at the edge-on frame.
 const visibility=(showFirst:boolean)=>(showFirst?[
  {visibility:"visible",offset:0},{visibility:"visible",offset:.52},{visibility:"hidden",offset:.52},{visibility:"hidden",offset:1}
 ]:[
  {visibility:"hidden",offset:0},{visibility:"hidden",offset:.52},{visibility:"visible",offset:.52},{visibility:"visible",offset:1}
 ]);
 let cleaned=false;
 const timing=motion.effect?.getTiming()??{};
 const sides=[front.animate(visibility(true),timing),back.animate(visibility(false),timing)];
 void motion.ready.then(()=>{if(!cleaned)for(const side of sides)side.startTime=motion.startTime;}).catch(()=>{});
 const cleanup=()=>{
  if(cleaned)return;cleaned=true;motion.cancel();sides.forEach(side=>side.cancel());host.remove();
  source.style.visibility=sourceVisibility;panel.style.visibility=panelVisibility;
  unlock(source);unlock(panel);
 };
 motion.onfinish=()=>{
  // Swap atomically: never paint an old snapshot over the live destination.
  cleanup();
  done();
  if(reverse)playCardFusion(source);
 };
 return cleanup;
}

const fusions=new Set<()=>void>();
export function cancelCardFusions(){fusions.forEach(cancel=>cancel());}
function playCardFusion(source:HTMLElement){
 if(matchMedia("(prefers-reduced-motion: reduce)").matches||document.documentElement.dataset.motion==="off")return;
 const outline=source.querySelector<SVGSVGElement>(".rf-surface-outline");
 if(!outline)return;
 const wave=document.createElement("span");wave.className="rf-fusion-wave";wave.setAttribute("aria-hidden","true");
 const rim=outline.cloneNode(true) as SVGSVGElement;rim.removeAttribute("class");rim.classList.add("rf-fusion-rim");
 const path=rim.querySelector("path");if(path){path.setAttribute("pathLength","100");}
 const beam=document.createElement("i");beam.className="rf-fusion-beam";
 wave.append(beam,rim);source.appendChild(wave);
 const animations=[wave.animate([{opacity:0},{opacity:1,offset:.15},{opacity:.8,offset:.55},{opacity:0}],{duration:950,easing:"ease-out"}),
  beam.animate([{transform:"translateY(120%)",opacity:0},{opacity:1,offset:.2},{transform:"translateY(-420%)",opacity:0}],{duration:850,easing:"cubic-bezier(.18,.65,.3,1)"} )];
 if(path)animations.push(path.animate([{strokeDashoffset:"100",opacity:0},{opacity:1,offset:.18},{strokeDashoffset:"0",opacity:0}],{duration:950,easing:"ease-out"}));
 const clear=()=>{wave.remove();fusions.delete(cancel);};
 const cancel=()=>{animations.forEach(animation=>animation.cancel());clear();};
 fusions.add(cancel);
 void Promise.allSettled(animations.map(a=>a.finished)).then(clear);
}
