import {playCatalogFeedback} from "./catalog-feedback";

const interactive="a[href],button:not(:disabled),summary,select,input,textarea,[role=button]";
const surfaces=interactive+",.skill-origin,.detail-tags span,.skill-hero-copy h1,.skill-reference-preview,.skill-code-preview,.skill-file-tree-root";
const ease="cubic-bezier(.18,.83,.26,1)";
const enabled=()=>document.documentElement.dataset.motion!=="off"&&!matchMedia("(prefers-reduced-motion: reduce)").matches;

/** One pointer frame per page, including controls mounted after a tab change. */
export function attachSkillInteractions(){
 const page=document.querySelector<HTMLElement>(".skill-detail-page");
 if(!page)return;
 const controller=new AbortController();
 const options={signal:controller.signal,passive:true,capture:true};
 let frame=0,lastHover=0,lastAction=0;
 let active:HTMLElement|null=null;
 function clear(){
  cancelAnimationFrame(frame);
  active?.removeAttribute("data-skill-tilt");
  for(const key of ["--sx","--sy","--ax","--ay"])active?.style.removeProperty(key);
  active=null;
 }
 function find(e:Event,selector:string){
  const el=e.target instanceof Element?e.target.closest<HTMLElement>(selector):null;
  return el?.closest(".skill-detail-page,.skill-home-nav,.legal-site-footer")?el:null;
 }
 function move(event:PointerEvent){
  if(event.pointerType==="touch"||!enabled()){if(active)clear();return;}
  const el=find(event,surfaces);
  if(el!==active){
   clear();active=el;
   const now=performance.now();
   if(el?.matches(interactive)&&navigator.userActivation?.hasBeenActive&&now-lastHover>150){
    lastHover=now;playCatalogFeedback("hover");
   }
  }
  if(!el)return;
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(()=>{
   const box=el.getBoundingClientRect();
   const x=Math.max(0,Math.min(1,(event.clientX-box.left)/(box.width||1)));
   const y=Math.max(0,Math.min(1,(event.clientY-box.top)/(box.height||1)));
   el.dataset.skillTilt="";
   el.style.setProperty("--sx",x*100+"%");
   el.style.setProperty("--sy",y*100+"%");
   el.style.setProperty("--ax",(0.5-y)*8+"deg");
   el.style.setProperty("--ay",(x-0.5)*10+"deg");
  });
 }
 function press(event:Event){
  const el=find(event,interactive);
  if(!el||!enabled()||el.matches("[aria-disabled=true]"))return;
  if(event.type==="focusin"&&!el.matches(":focus-visible"))return;
  if(event.type==="click"&&el.matches("input,textarea,select"))return;
  if(event.type==="change"&&el.matches("textarea,input:not([type=checkbox],[type=radio],[type=range])"))return;
  if(event.type==="focusin"&&event.target instanceof Element&&event.target.matches("[role=tab]"))return;
  lastAction=performance.now();
  if(!el.matches("[data-cinema-motion],[data-sound-toggle]")){
   playCatalogFeedback(event.type==="focusin"?"hover":el.matches("[role=tab],.skill-format button")?"next":
    el.matches("summary")&&el.parentElement?.hasAttribute("open")||el.closest("footer")?"back":"open");
  }
  el.animate([{scale:"1"},{scale:".955",offset:.2},{scale:"1.022",offset:.62},{scale:"1"}],{duration:390,easing:ease});
  el.querySelector("svg")?.animate([{rotate:"y 0deg"},{rotate:"y 32deg",scale:"1.18"},{rotate:"y 0deg",scale:"1"}],{duration:440,easing:ease});
 }
 const observer=new MutationObserver(records=>{
  if(!enabled())return;
  const changes=new Set<HTMLElement>();
  for(const r of records){
   const el=r.target instanceof HTMLElement?r.target:r.target.parentElement;
   if(!el||el.closest("[hidden]"))continue;
   if(r.attributeName==="aria-selected"&&el.matches('[aria-selected="true"]')){
    el.scrollIntoView({block:"nearest",inline:"nearest",behavior:"smooth"});
    if(performance.now()-lastAction>110)playCatalogFeedback("next");
    page.querySelector(".skill-hero-orbit-inner")?.animate([{rotate:"y 0deg"},{rotate:"y 360deg"}],{duration:680,easing:ease});
   }
   const target=el.closest<HTMLElement>('[role=status],[role=alert],.community-error,[aria-pressed],.skill-format button,details[open],[aria-expanded]');
   if(target)changes.add(target);
   for(const child of r.addedNodes){
    if(child instanceof HTMLElement&&child.matches('[role=status],[role=alert],.community-error,.skill-related-tile,.skill-tree-file'))changes.add(child);
   }
  }
  let index=0;
  for(const el of changes){
   if(index>=8)break;
   el.animate([{filter:"brightness(1.4)",translate:"0 3px"},{filter:"brightness(1)",translate:"0 0"}],{duration:380,delay:index++*28,easing:ease});
   if(lastAction>0&&el.matches('[role=status],[role=alert],.community-error')&&performance.now()-lastAction>180&&performance.now()-lastAction<6000){
    playCatalogFeedback(el.matches('[role=alert],.community-error')?"back":"hype");
    lastAction=0;
   }
  }
 });
 observer.observe(page,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["aria-selected","aria-pressed","aria-expanded","open"]});
 document.addEventListener("pointermove",move,options);
 document.addEventListener("pointerleave",clear,{signal:controller.signal});
 window.addEventListener("blur",clear,options);
 window.addEventListener("roforge-visual-preferences",clear,options);
 for(const name of ["click","focusin","change"])document.addEventListener(name,press,options);
 return()=>{clear();observer.disconnect();controller.abort();};
}
