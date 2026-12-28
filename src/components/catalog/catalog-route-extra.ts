export function makeCatalogFlightLayer(el:HTMLElement){
 const box=el.getBoundingClientRect(),layer=document.createElement("div"),clone=el.cloneNode(true) as HTMLElement;
 clone.querySelectorAll("[id]").forEach(n=>n.removeAttribute("id"));clone.removeAttribute("id");
 layer.className="rf-motion-layer";layer.inert=true;layer.setAttribute("aria-hidden","true");
 Object.assign(layer.style,{left:box.left+"px",top:box.top+"px",width:box.width+"px",height:box.height+"px"});
 clone.classList.add("rf-motion-clone");layer.appendChild(clone);document.body.appendChild(layer);
 return {layer,box};
}
export function echoCatalogFlight(card:HTMLElement,animate:(el:Element,frames:Keyframe[],options:KeyframeAnimationOptions)=>Animation){
 const list=card.closest("[data-cinema-list]");if(!list)return;
 const base=card.getBoundingClientRect();
 list.querySelectorAll<HTMLElement>("[data-cinema-card]").forEach(el=>{
  if(el===card)return;
  const b=el.getBoundingClientRect(),distance=Math.hypot(b.x+b.width/2-base.x-base.width/2,b.y+b.height/2-base.y-base.height/2);
  if(distance<=850)animate(el,[{translate:"0 0"},{translate:"0 -5px",offset:.28},{translate:"0 2px",offset:.62},{translate:"0 0"}],
   {duration:480,delay:Math.min(260,distance*.32),easing:"cubic-bezier(.2,.7,.2,1)"});
 });
}
