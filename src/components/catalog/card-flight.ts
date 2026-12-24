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
 Object.assign(host.style,{left:b.left+"px",top:b.top+"px",width:b.width+"px",height:b.height+"px"});
 host.inert=true;host.setAttribute("aria-hidden","true");
 const front=document.createElement("div");front.className="rf-catalog-reference preview-flight-front";
 const copy=source.cloneNode(true) as HTMLElement;delete copy.dataset.flight;
 Object.assign(copy.style,{position:"absolute",left:"0",top:"0",width:a.width+"px",height:a.height+"px",margin:"0",transformOrigin:"top left",transform:`scale(${b.width/a.width},${b.height/a.height})`});
 front.appendChild(copy);
 const back=document.createElement("div");back.className="rf-catalog-reference preview-flight-back";
 const face=panel.cloneNode(true) as HTMLElement;
 Object.assign(face.style,{width:b.width+"px",height:b.height+"px",boxSizing:"border-box",maxHeight:"none",margin:"0",visibility:"visible",transform:"none",opacity:"1"});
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
 let fade:Animation|undefined,cleaned=false;
 const cleanup=()=>{
  if(cleaned)return;cleaned=true;motion.cancel();fade?.cancel();host.remove();
  source.style.visibility=sourceVisibility;panel.style.visibility=panelVisibility;
  unlock(source);unlock(panel);
 };
 motion.onfinish=()=>{
  // The destination stays at its own natural size throughout. Blend identical
  // pixels over it before removing the moving layer.
  if(reverse){source.style.visibility=sourceVisibility;playCardFusion(source);}
  else panel.style.visibility=panelVisibility;
  fade=host.animate([{opacity:1},{opacity:0}],{duration:110,easing:"ease-out",fill:"forwards"});
  fade.onfinish=()=>{
   cleanup();
   done();
  };
 };
 return cleanup;
}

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
 void Promise.allSettled(animations.map(a=>a.finished)).then(()=>wave.remove());
}
