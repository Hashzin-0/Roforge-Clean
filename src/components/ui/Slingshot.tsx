"use client";

import {useEffect,useRef,type ReactNode} from "react";
import {ArrowRight} from "lucide-react";

/* Adapted from Bencho's Slingshot (MIT): https://bencho.dev/blocks/slingshot
   Attribution and license: docs/licenses/bencho-slingshot.md. */

/* ══ Slingshot ════════════════════════════════════════════
   An ink ball resting in an elastic socket in the middle of the
   card. Pull it back and let go: it flies on an arc, bounces off the
   card's own sides and top, settles on the floor and comes back to
   the band. Roforge keeps that movement but uses its existing arrow
   as the projectile, with no visible ball or socket at rest.

   ── THE BAND IS THE SOCKET, STRETCHED ───────────────────
   The ball sits in a socket, and pulling it out does not draw a
   string: the socket itself stretches into a capsule that hugs both
   circles — the hull of the two, their outer tangents joined by the
   arcs. The arrow in the ball turns to point where it will go. Let
   go and the band snaps back on a spring, past its rest and home.
   Here the same hull is an open-ended-looking wash (small radii).

   ── THE BAND IS A SPRING, THE FLIGHT IS GRAVITY ─────────
   How far the ball is pulled from its rest, capped on a rubber
   curve, sets the speed it leaves with, straight back the other way,
   and it grows faster than the pull: a full stretch throws hardest.
   From there it is gravity, the walls and the floor. */

/* the ball, its socket and the pull all about a fifth larger than
   they were (2026-10-25), so the slingshot reads at a size on the
   wall; the frame keeps its room to fly. Roforge scales logical
   units to the existing arrow and uses the real row as the frame. */
const W=360,H=260,R=29;
const REST={x:W/2,y:H/2};
const PULL=118;
/* the band gives freely up to this share of PULL, then stiffens */
const FREE=.6;
/* the most the ball trembles at full strain, px */
const SHAKE=.7;
const K=13,G=700;
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
/* how far the ball goes for how far the hand goes, both over PULL:
   one for one at first, then a steep rubber curve that only creeps
   toward the end however far you drag */
export const elasticPull=(u:number)=>u<=FREE?u:FREE+(1-FREE)*Math.tanh(((u-FREE)/(1-FREE))*.7);
/* the strain at the end of the band, 0 until nearly taut, 1 at it */
const strainOf=(m:number)=>clamp((m-.9)/.08,0,1);

/* ── dust ──────────────────────────────────────────────────
   A burst of SPARKS off the sling as the ball leaves it, and only
   then — none on the bounces (taken off 2026-10-26). Each is a short
   streak along its own flight, longer the faster it goes, so the
   burst reads as thrown rather than dropped. They fan about 100
   degrees and stop short: the first try, 160 degrees and fast, flew
   too wide and too far. Each slows, sinks a little and fades in half a
   second. In the block's own ink, so it stays monochrome and
   inverts with the fill. A fixed pool of SVG lines, drawn into from
   the same loop as the arrow — no element is made or thrown away
   while it flies. Off under reduced motion. */
const POOL=36;
type Speck={x:number;y:number;vx:number;vy:number;t:number;life:number;r:number};
type Grip={id:number;startX:number;startY:number;dragged:boolean};

/* two circles and the outer tangents between them: a capsule that
   hugs both, or the bigger circle alone when one holds the other */
export function slingshotHull(ax:number,ay:number,ra:number,bx:number,by:number,rb:number){
 const d=Math.hypot(bx-ax,by-ay);
 if(d<=Math.abs(ra-rb)+.5)return `M${ax-ra},${ay}a${ra},${ra} 0 1,0 ${ra*2},0a${ra},${ra} 0 1,0 ${-ra*2},0Z`;
 const th=Math.atan2(by-ay,bx-ax),ph=Math.acos(clamp((ra-rb)/d,-1,1));
 const p=(cx:number,cy:number,r:number,t:number)=>`${(cx+r*Math.cos(t)).toFixed(2)},${(cy+r*Math.sin(t)).toFixed(2)}`;
 return `M${p(ax,ay,ra,th+ph)}L${p(bx,by,rb,th+ph)}A${rb},${rb} 0 0,0 ${p(bx,by,rb,th-ph)}L${p(ax,ay,ra,th-ph)}A${ra},${ra} 0 1,0 ${p(ax,ay,ra,th+ph)}Z`;
}

export function Slingshot({children,mirror=false,stage="row",power=100,bounce=30}:{
 children?:ReactNode;mirror?:boolean;stage?:"row"|"card";
 /** How hard the band throws, %. */
 power?:number;
 /** How lively a bounce off the walls is, 0..100. */
 bounce?:number;
}){
 const box=useRef<HTMLSpanElement>(null),overlay=useRef<SVGSVGElement>(null),band=useRef<SVGPathElement>(null),dust=useRef<SVGGElement>(null);
 useEffect(()=>{
  const projectile=box.current,frame=overlay.current,path=band.current,pool=dust.current;
  const row=projectile?.closest<HTMLAnchorElement>("a");
  if(mirror||!projectile||!frame||!path||!pool||!row)return;

  const bounds=stage==="card"?row.closest("article")??row:row;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const s={x:REST.x,y:REST.y,vx:0,vy:0,phase:"rest" as "rest"|"held"|"fly"|"gone",
   bx:REST.x,by:REST.y,bvx:0,bvy:0,still:0,raf:0,last:0,appear:1,strain:0,
   left:0,right:W,top:0,floor:H,scale:1,grip:null as Grip|null,specks:[] as Speck[],pull:0,fired:true,gone:0};
  let blockClickUntil=0,lastActive=-1;
  const rest=()=>{
   s.phase="rest";s.x=REST.x;s.y=REST.y;s.vx=0;s.vy=0;s.appear=1;s.still=0;s.strain=0;
  };
  const clear=()=>{
   cancelAnimationFrame(s.raf);s.raf=0;s.grip=null;s.specks.length=0;rest();
   s.bx=REST.x;s.by=REST.y;s.bvx=0;s.bvy=0;paint(0);
  };
  const walls=()=>{
   const a=projectile.getBoundingClientRect(),b=bounds.getBoundingClientRect();
   s.scale=stage==="card"?Math.max(.32,a.width/130):a.width/130||1;
   frame.style.width=(W*s.scale)+"px";
   const cx=a.left+a.width/2,cy=a.top+a.height/2;
   s.left=REST.x+(b.left-cx)/s.scale;s.right=REST.x+(b.right-cx)/s.scale;
   s.top=REST.y+(b.top-cy)/s.scale;s.floor=REST.y+(b.bottom-cy)/s.scale;
  };
  function paint(now:number){
   const sp=Math.hypot(s.vx,s.vy),st=s.phase==="fly"?clamp(sp/2400,0,.22):0;
   const strain=s.phase==="held"&&!reduced.matches?s.strain*SHAKE:0;
   const x=s.x+strain*Math.sin(now*.06),y=s.y+strain*Math.cos(now*.049);
   const heading=s.phase==="fly"?Math.atan2(s.vy,s.vx):s.phase==="held"&&Math.hypot(x-REST.x,y-REST.y)>5?Math.atan2(REST.y-y,REST.x-x):0;
   // The resource row renders two arrow appearances through its liquid mask.
   // Share the physics on the row and keep the SVG morph's own transform untouched.
   row!.style.setProperty("--sls-x",`${((x-REST.x)*s.scale).toFixed(2)}px`);
   row!.style.setProperty("--sls-y",`${((y-REST.y)*s.scale).toFixed(2)}px`);
   row!.style.setProperty("--sls-angle",`${heading+(stage==="card"&&(s.phase==="fly"||(s.phase==="held"&&Math.hypot(x-REST.x,y-REST.y)>5))?Math.PI/4:0)}rad`);
   row!.style.setProperty("--sls-sx",String((1+st)*s.appear));
   row!.style.setProperty("--sls-sy",String((1-st*.7)*s.appear));
   row!.style.setProperty("--sls-opacity",s.phase==="gone"?"0":"1");
   const length=Math.hypot(s.bx-REST.x,s.by-REST.y);
   // No ball, floating disk or visible round socket in this variant.
   path!.setAttribute("d",length<1?"":slingshotHull(REST.x,REST.y,3,s.bx,s.by,7));
   path!.setAttribute("opacity",String(clamp(length/13,0,1)));
   const active=Math.max(lastActive,s.specks.length);
   for(let i=0;i<active;i++){
    const line=pool!.children[i] as SVGLineElement,p=s.specks[i];
    if(!p){line.setAttribute("opacity","0");continue;}
    const v=Math.hypot(p.vx,p.vy)||1,len=clamp(v*.028,1.5,12);
    line.setAttribute("x1",p.x.toFixed(1));line.setAttribute("y1",p.y.toFixed(1));
    line.setAttribute("x2",(p.x-p.vx/v*len).toFixed(1));line.setAttribute("y2",(p.y-p.vy/v*len).toFixed(1));
    line.setAttribute("stroke-width",p.r.toFixed(2));line.setAttribute("opacity",(.6*(1-p.t/p.life)**1.4).toFixed(3));
   }
   lastActive=s.specks.length;
  }
  const puff=(x:number,y:number,dx:number,dy:number)=>{
   if(reduced.matches)return;
   const aim=Math.atan2(dy,dx),count=Math.round(12+s.pull*10),speed=150+s.pull*170;
   for(let i=0;i<count;i++){
    const a=aim+(Math.random()-.5)*1.7,v=speed*(.45+Math.random()*.9);
    s.specks.push({x:x+(Math.random()-.5)*10,y:y+(Math.random()-.5)*10,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,life:.35+Math.random()*.35,r:1.1+Math.random()*.9});
   }
   if(s.specks.length>POOL)s.specks.splice(0,s.specks.length-POOL);
  };
  const step=(dt:number)=>{
   if(s.appear<1)s.appear=Math.min(1,s.appear+dt*5);
   /* the band's end: on the arrow in the hand, sprung home otherwise */
   let banding=false;
   if(s.phase==="held"){s.bx=s.x;s.by=s.y;s.bvx=s.bvy=0;}
   else{
    const k=900,c=2*Math.sqrt(k)*.32;
    s.bvx+=(-k*(s.bx-REST.x)-c*s.bvx)*dt;s.bvy+=(-k*(s.by-REST.y)-c*s.bvy)*dt;
    s.bx+=s.bvx*dt;s.by+=s.bvy*dt;
    banding=Math.abs(s.bx-REST.x)+Math.abs(s.by-REST.y)+(Math.abs(s.bvx)+Math.abs(s.bvy))*.01>.05;
    if(!banding){s.bx=REST.x;s.by=REST.y;s.bvx=s.bvy=0;}
   }
   /* specks drift on, slowing, sinking a touch, until they fade */
   const drag=Math.exp(-4*dt);
   for(let i=s.specks.length-1;i>=0;i--){
    const p=s.specks[i];p.t+=dt;if(p.t>=p.life){s.specks.splice(i,1);continue;}
    p.vx*=drag;p.vy=p.vy*drag+60*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
   }
   if(s.phase==="gone"){s.gone+=dt;if(s.gone>=.20){rest();s.appear=0;}return true;}
   if(s.phase!=="fly")return s.appear<1||banding||s.specks.length>0;
   /* the moment the arrow crosses the sling's middle on its way out:
      the burst comes off the SLING, at the rim the arrow leaves
      through, fanned along the throw — not off the arrow where it
      was held. More, and faster, for a harder pull */
   if(!s.fired&&(s.x-REST.x)*s.vx+(s.y-REST.y)*s.vy>=0){
    s.fired=true;const sp=Math.hypot(s.vx,s.vy)||1,ux=s.vx/sp,uy=s.vy/sp;
    puff(REST.x+ux*12,REST.y+uy*12,ux,uy);
   }
   const e=.2+clamp(bounce/100,0,1)*.6;
   s.vy+=G*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
   /* a fast arrow is drawn stretched along its flight: meet the card's
      edge with the tip of the stretch, not its middle, or it clips */
   const m=R*(1+clamp(Math.hypot(s.vx,s.vy)/2400,0,.22));
   if(s.x<s.left+m){s.x=s.left+m;s.vx=Math.abs(s.vx)*e;}
   if(s.x>s.right-m){s.x=s.right-m;s.vx=-Math.abs(s.vx)*e;}
   if(s.y<s.top+m){s.y=s.top+m;s.vy=Math.abs(s.vy)*e;}
   if(s.y>s.floor-R){s.y=s.floor-R;s.vy=-Math.abs(s.vy)*e;s.vx*=.8;if(Math.abs(s.vy)<40)s.vy=0;}
   /* at rest on the floor for a moment: back to the band */
   if(s.y>=s.floor-R-.5&&Math.abs(s.vx)<12&&Math.abs(s.vy)<1){s.still+=dt;if(s.still>.5){s.phase="gone";s.gone=0;}}
   else s.still=0;
   return true;
  };
  const wake=()=>{
   if(s.raf)return;
   s.last=performance.now();
   const tick=(now:number)=>{
    const dt=Math.min(.033,Math.max(0,(now-s.last)/1000));s.last=now;
    let busy=false;for(let i=0;i<3;i++)busy=step(dt/3)||busy;
    paint(now);s.raf=busy||s.phase==="held"?requestAnimationFrame(tick):0;
   };
   s.raf=requestAnimationFrame(tick);
  };
  const down=(e:PointerEvent)=>{
   if(reduced.matches||document.documentElement.dataset.motion==="off"||s.grip||e.button!==0||!e.isPrimary||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||s.phase!=="rest")return;
   walls();s.grip={id:e.pointerId,startX:e.clientX,startY:e.clientY,dragged:false};
  };
  const move=(e:PointerEvent)=>{
   const g=s.grip;if(!g||g.id!==e.pointerId)return;
   let dx=e.clientX-g.startX,dy=e.clientY-g.startY;
   if(!g.dragged&&Math.hypot(dx,dy)<8)return;
   if(!g.dragged){g.dragged=true;s.phase="held";projectile.setPointerCapture(e.pointerId);}
   dx/=s.scale;dy/=s.scale;const d=Math.hypot(dx,dy);
   /* the band gives freely, then stiffens hard near its end */
   const m=elasticPull(d/PULL),scale=d>0?m*PULL/d:0;
   s.x=clamp(REST.x+dx*scale,s.left+R,s.right-R);s.y=clamp(REST.y+dy*scale,s.top+R,s.floor-R);
   s.strain=strainOf(m);wake();
  };
  const finish=(e:PointerEvent,cancel:boolean)=>{
   const g=s.grip;if(!g||g.id!==e.pointerId)return;
   s.grip=null;if(projectile.hasPointerCapture(e.pointerId))projectile.releasePointerCapture(e.pointerId);
   if(!g.dragged)return;
   if(!cancel)blockClickUntil=performance.now()+500;
   s.strain=0;
   const pull=Math.hypot(REST.x-s.x,REST.y-s.y);
   if(cancel||pull<8){rest();wake();return;}
   /* the further the band is stretched, the more each pixel of it is
      worth: a short tug is a lob, a full stretch nearly twice the old
      top speed (0.7 + 1.1·u², so 0.8x at a third, 1.1x at 60%, 1.8x taut) */
   s.pull=clamp(pull/PULL,0,1);
   const k=K*clamp(power/100,0,2)*(.7+1.1*s.pull*s.pull);
   s.vx=(REST.x-s.x)*k;s.vy=(REST.y-s.y)*k;s.phase="fly";s.fired=false;wake();
  };
  const up=(e:PointerEvent)=>finish(e,false),cancel=(e:PointerEvent)=>finish(e,true);
  const click=(e:MouseEvent)=>{
   // Suppress only the terminal click of the drag; tap, keyboard and the
   // existing navigation delay on touch remain exactly the row's job.
   if(e.detail&&performance.now()<blockClickUntil){blockClickUntil=0;e.preventDefault();e.stopImmediatePropagation();}
  };
  const newPointer=()=>{blockClickUntil=0;};
  const preventNativeDrag=(e:DragEvent)=>{if(s.grip)e.preventDefault();};
  const visibility=()=>{if(document.hidden)clear();};
  projectile.addEventListener("pointerdown",down);
  projectile.addEventListener("lostpointercapture",cancel);
  row.addEventListener("pointerdown",newPointer,true);
  row.addEventListener("click",click,true);row.addEventListener("dragstart",preventNativeDrag);
  window.addEventListener("pointermove",move);window.addEventListener("pointerup",up);window.addEventListener("pointercancel",cancel);
  document.addEventListener("visibilitychange",visibility);
  reduced.addEventListener("change",clear);
  const resize=new ResizeObserver(()=>{if(s.phase!=="rest")clear();});resize.observe(bounds);
  return()=>{
   clear();resize.disconnect();
   projectile.removeEventListener("pointerdown",down);projectile.removeEventListener("lostpointercapture",cancel);
   row.removeEventListener("pointerdown",newPointer,true);row.removeEventListener("click",click,true);row.removeEventListener("dragstart",preventNativeDrag);
   window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up);window.removeEventListener("pointercancel",cancel);
   document.removeEventListener("visibilitychange",visibility);reduced.removeEventListener("change",clear);
  };
 },[mirror,power,bounce,stage]);
 return <span ref={box} className="sls" data-sls-stage={stage} data-sls-mirror={mirror?"yes":undefined} aria-hidden="true">
  {!mirror&&<svg ref={overlay} className="sls-svg" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
   <path ref={band} className="sls-band"/>
   <g ref={dust} className="sls-dust">{Array.from({length:POOL},(_,i)=><line key={i} opacity="0"/>)}</g>
  </svg>}
  <span className="sls-arrow">{children??<ArrowRight size={28} strokeWidth={2}/>}</span>
 </span>;
}
