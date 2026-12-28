export type ChipKind="tag"|"seal";
export type Departure={started:boolean;remove:()=>void};

export function catalogChipMotionAllowed() {
 return document.documentElement.dataset.motion!=="off"&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** A non-interactive twin breaks out of the card's clipped coordinate space. */
export function departCatalogChip(node:HTMLButtonElement,kind:ChipKind,label:string):Departure {
 const box=node.getBoundingClientRect();
 if(!catalogChipMotionAllowed()||!box.width||!box.height||!node.animate)return {started:false,remove:()=>{}};
 const carrier=document.createElement("div"),face=document.createElement("div");
 carrier.className="rf-chip-departure";
 carrier.dataset.chipDeparture=kind;
 carrier.setAttribute("aria-hidden","true");
 const computed=getComputedStyle(node);
 Object.assign(carrier.style,{
  left:box.left+"px",top:box.top+"px",width:box.width+"px",height:box.height+"px",
  color:computed.color,font:computed.font,letterSpacing:computed.letterSpacing,
 });
 face.className=kind==="tag"?"rf-chip-twin rf-chip-twin-tag":"rf-chip-twin rf-chip-twin-seal";
 if(kind==="tag")face.textContent=label;
 else{
  const glyph=node.querySelector("svg");
  if(glyph)face.append(glyph.cloneNode(true));
 }
 carrier.append(face);
 document.body.append(carrier);
 const remove=()=>{for(const animation of carrier.getAnimations({subtree:true}))animation.cancel();carrier.remove();};
 if(kind==="tag"){
  const distance=Math.ceil(window.innerHeight-box.top+box.height+36);
  face.animate([
   {boxShadow:"inset 0 0 0 0 #ffd89c00",filter:"brightness(1.05)"},
   {boxShadow:"inset 0 0 13px 2px #ffcb82",filter:"brightness(1.7)",offset:.24},
   {boxShadow:"inset 0 0 4px 1px #d96d32",filter:"brightness(1.0)"},
  ],{duration:480,easing:"ease-out"});
  const motion=carrier.animate([
   {transform:"translate3d(0,0,0)",opacity:1},
   {transform:"translate3d(0,-2px,0)",opacity:1,offset:.14},
   {transform:"translate3d(10px,80px,0)",opacity:.96,offset:.47},
   {transform:`translate3d(28px,${distance}px,0)`,opacity:.82},
  ],{duration:740,easing:"cubic-bezier(.36,.01,.84,.48)",fill:"forwards"});
  motion.onfinish=remove;
 }else{
  face.animate([
   {transform:"perspective(140px) rotateY(0deg)",opacity:1,filter:"brightness(1)"},
   {transform:"perspective(140px) rotateY(260deg)",opacity:1,filter:"brightness(2)",offset:.39},
   {transform:"perspective(140px) rotateY(510deg)",opacity:.7,filter:"brightness(2.3) blur(1px)",offset:.65},
   {transform:"perspective(140px) rotateY(720deg)",opacity:0,filter:"brightness(1.7) blur(7px)"},
  ],{duration:445,easing:"cubic-bezier(.32,.04,.28,1)",fill:"forwards"});
  for(let i=0;i<16;i++){
   const particle=document.createElement("i"),angle=i*2.39996,range=19+(i%5)*9;
   particle.className="rf-chip-vapor";
   particle.style.width=(3+(i%3)*2)+"px";
   particle.style.height=(1+(i%4))+"px";
   carrier.append(particle);
   particle.animate([
    {transform:"translate(0,0)",opacity:0,filter:"blur(0px)"},
    {opacity:.96,offset:.13},
    {transform:`translate(${Math.cos(angle)*range*.65}px,${Math.sin(angle)*range*.55-18}px) rotate(${i*30}deg)`,opacity:.72,offset:.48},
    {transform:`translate(${Math.cos(angle)*range*1.45}px,${Math.sin(angle)*range-54}px) rotate(${i*62}deg)`,opacity:0,filter:"blur(4px)"},
   ],{duration:470+i%4*36,delay:112+i%3*42,easing:"cubic-bezier(.08,.63,.19,1)",fill:"both"});
  }
  const tail=carrier.animate([{opacity:1},{opacity:1,offset:.85},{opacity:0}],{duration:820,fill:"forwards"});
  tail.onfinish=remove;
 }
 return {started:true,remove};
}

export function illuminateCatalogChip(node:HTMLElement,kind:ChipKind) {
 const flame=node.querySelector<HTMLElement>(".rf-chip-light");
 if(!flame||!flame.animate)return;
 flame.getAnimations().forEach(animation=>animation.cancel());
 const light=flame.animate([
  {clipPath:"polygon(0 0,0 0,0 100%,0 100%)",opacity:1},
  {clipPath:"polygon(0 0,100% 0,100% 100%,0 100%)",opacity:1,offset:.46},
  {clipPath:"polygon(100% 0,100% 0,100% 100%,100% 100%)",opacity:.22},
 ],{duration:kind==="tag"?390:270,easing:"cubic-bezier(.16,.72,.21,1)"});
 light.id="rf-chip-light";
 return light;
}

export function reforgeCatalogChip(node:HTMLElement,kind:ChipKind) {
 const id="rf-chip-reappear-"+kind;
 node.getAnimations().filter(animation=>animation.id===id).forEach(animation=>animation.cancel());
 const ripple=node.animate([
  {opacity:.28,clipPath:"polygon(0 45%,0 45%,0 57%,0 57%)",filter:"brightness(2.9) blur(2px)"},
  {opacity:1,clipPath:"polygon(0 42%,100% 32%,100% 60%,0 69%)",filter:"brightness(2.15)",offset:.35},
  {opacity:1,clipPath:"polygon(0 0,100% 0,100% 100%,0 100%)",filter:"brightness(1.33)",offset:.72},
  {opacity:1,clipPath:"none",filter:"none"},
 ],{duration:kind==="seal"?625:555,easing:"cubic-bezier(.19,.76,.25,1)",fill:"backwards"});
 ripple.id=id;
 illuminateCatalogChip(node,kind);
 return ripple;
}
