import {YEAR_ROLL_MS,GREETING_START_MS,greetingGlyphs,greetingSequence,greetingLineRanges,yearRollProgress,clockReadoutMode,localClockFace} from "@/lib/header-clock";
const TAU=Math.PI*2;
type Stage={cx:number;cy:number;radius:number};
type ClockState={anchor:Date;targetMs:number;year:number;preview:boolean;zone?:string;angles:{hour:number;minute:number;second:number}};
type Countdown={days:number;hours:number;minutes:number;seconds:number;remaining:number};
const pad=(n:number)=>String(n).padStart(2,"0");

export function countdownParts(nowMs:number,targetMs:number):Countdown {
  const remaining=Math.max(0,targetMs-nowMs),whole=Math.ceil(remaining/1000);
  return {remaining,days:Math.floor(whole/86400),hours:Math.floor(whole%86400/3600),minutes:Math.floor(whole%3600/60),seconds:whole%60};
}
export type SkyColors={cold:string;warm:string;soft:string;hour:string;minute:string;second:string};
export const skyColors=(light:boolean):SkyColors=>light?
  {cold:"91,105,157",warm:"163,87,36",soft:"109,93,148",hour:"#97521e",minute:"#384e83",second:"#be6c2e"}:
  {cold:"145,179,239",warm:"241,179,105",soft:"126,108,210",hour:"#f8d9a6",minute:"#d0e3ff",second:"#ffbd72"};
export const rgba=(color:string,alpha:number)=>`rgba(${color},${alpha})`;
function ring(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,color:string,width=1){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke();
}
function polar(r:number,a:number){return {x:Math.sin(a)*r,y:-Math.cos(a)*r};}
/** Static astronomical engraving: no filled circle or card surface. The
 * layered open rings and tick marks belong to the same background canvas
 * as the nebula, including the portions extending beyond the viewport. */
export function paintClockPlate(ctx:CanvasRenderingContext2D,stage:Stage,colors:SkyColors,light:boolean){
  const {cx,cy,radius:r}=stage;
  ctx.save();ctx.translate(cx,cy);
  const haze=ctx.createRadialGradient(0,0,r*.18,0,0,r*1.58);
  haze.addColorStop(0,rgba(colors.cold,light?.032:.055));
  haze.addColorStop(.58,rgba(colors.soft,light?.048:.092));
  haze.addColorStop(.80,rgba(colors.warm,light?.016:.032));haze.addColorStop(1,rgba(colors.warm,0));
  ctx.fillStyle=haze;ctx.beginPath();ctx.arc(0,0,r*1.58,0,TAU);ctx.fill();
  ring(ctx,0,0,r*1.42,rgba(colors.cold,.15),.7);
  ring(ctx,0,0,r*1.26,rgba(colors.soft,.30),.9);
  ring(ctx,0,0,r*1.135,rgba(colors.warm,.42),1.15);
  ring(ctx,0,0,r*1.10,rgba(colors.cold,.37),.9);
  ring(ctx,0,0,r,rgba(colors.warm,.62),1.35);
  ring(ctx,0,0,r*.962,rgba(colors.cold,.40),.9);
  ring(ctx,0,0,r*.77,rgba(colors.cold,.22),.75);
  ring(ctx,0,0,r*.63,rgba(colors.soft,.18),.65);
  ctx.setLineDash([3,5]);ring(ctx,0,0,r*1.19,rgba(colors.cold,.30),.7);ctx.setLineDash([]);
  // Deliberate interrupted arcs suggest separate mechanical rings and give
  // the visual room to extend beyond the stage rather than an enclosing UI.
  for(let j=0;j<4;j++){
    const a=j*TAU/4+.11;
    ctx.strokeStyle=rgba(j%2?colors.cold:colors.warm,.47);
    ctx.lineWidth=Math.max(1.1,r*.008);
    ctx.beginPath();ctx.arc(0,0,r*1.30,a,a+TAU*.105);ctx.stroke();
    const p=polar(r*1.30,a+Math.PI*.5);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a+Math.PI*.5);
    ctx.fillStyle=rgba(colors.warm,.71);ctx.fillRect(-2,-2,4,4);ctx.restore();
  }
  for(let i=0;i<60;i++){
    const a=i*TAU/60,major=i%5===0,p=polar(r*(major?.827:.916),a),q=polar(r*.95,a);
    ctx.strokeStyle=rgba(major?colors.warm:colors.cold,major?.86:.48);
    ctx.lineWidth=major?Math.max(1.4,r*.008):Math.max(.65,r*.0032);
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
    if(i%5===0){
      const point=polar(r*1.135,a);
      ctx.fillStyle=rgba(colors.warm,.70);ctx.beginPath();ctx.arc(point.x,point.y,Math.max(1.1,r*.006),0,TAU);ctx.fill();
    }
  }
  const numerals=["XII","I","II","III","IV","V","VI","VII","VIII","IX","X","XI"];
  ctx.font=`500 ${Math.max(10,r*.075)}px Georgia,serif`;
  ctx.textAlign="center";ctx.textBaseline="middle";
  for(let i=0;i<12;i++){
    const p=polar(r*.76,i*TAU/12);
    ctx.fillStyle=rgba(i%3===0?colors.warm:colors.cold,i%3===0?.87:.52);
    ctx.fillText(numerals[i],p.x,p.y);
  }
  for(let i=0;i<12;i++){
    const angle=(i+.5)*TAU/12,p=polar(r*1.265,angle),q=polar(r*1.37,angle);
    ctx.strokeStyle=rgba(colors.cold,.22);ctx.lineWidth=.75;
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
  }
  ctx.restore();
}
/** Real clockwork geometry, drawn as translucent mechanical silhouettes:
 * gears mesh into the instrument's outer arcs, without a background box. */
function gear(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,teeth:number,angle:number,color:string){
  if(r<1)return;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.beginPath();
  for(let i=0;i<teeth;i++)for(let j=0;j<4;j++){
    const a=(i+j/4)*TAU/teeth,rad=r*(j===1||j===2?1:.84);
    const px=Math.cos(a)*rad,py=Math.sin(a)*rad;
    if(i===0&&j===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
  }
  ctx.closePath();ctx.strokeStyle=color;ctx.lineWidth=Math.max(.7,r*.018);ctx.stroke();
  ring(ctx,0,0,r*.66,color,.75);ring(ctx,0,0,r*.24,color,1.1);
  for(let i=0;i<5;i++){
    const a=i*TAU/5,p=polar(r*.27,a),q=polar(r*.63,a);
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
  }
  ctx.restore();
}
export type LivingClockPart="gear0"|"gear1"|"gear2"|"gear3"|"sweep"|"hour"|"minute"|"second"|"hub"|"inscription";
function drawHand(ctx:CanvasRenderingContext2D,cx:number,cy:number,len:number,angle:number,color:string,width:number,tail:number){
  const a=angle*Math.PI/180,tip=polar(len,a),back=polar(tail,a+Math.PI);
  ctx.lineCap="round";ctx.strokeStyle=color;ctx.lineWidth=width;
  ctx.beginPath();ctx.moveTo(cx+back.x,cy+back.y);ctx.lineTo(cx+tip.x,cy+tip.y);ctx.stroke();
}
/** Real wall-clock time and countdown are engraved onto the same instrument,
 * not mounted as a floating button or a separate UI reminder. */
export function paintLivingClock(ctx:CanvasRenderingContext2D,stage:Stage,colors:SkyColors,clock:ClockState|null,wallMs:number,t:number,energy:number,focused:boolean,light:boolean,animated:boolean,part?:LivingClockPart){
  const {cx,cy,radius:r}=stage;
  const localNow=wallMs;
  const elapsed=clock?Math.floor(localNow/1000)-Math.floor(clock.anchor.getTime()/1000):0;
  const angle=clock?{hour:clock.angles.hour+elapsed/120,minute:clock.angles.minute+elapsed*.1,
    second:clock.angles.second+elapsed*6}:{hour:0,minute:0,second:0};
  const count=clock?countdownParts(localNow,clock.targetMs):null,mode=clock?clockReadoutMode(localNow,clock.targetMs):"countdown";
  const gears=[
    {x:cx-r*.98,y:cy+r*.62,r:r*.235,teeth:15,angle:t*.11},
    {x:cx-r*.67,y:cy+r*.84,r:r*.18,teeth:12,angle:-t*.14+.26},
    {x:cx+r*.94,y:cy-r*.49,r:r*.21,teeth:14,angle:-t*.12+.19},
    {x:cx+r*1.20,y:cy-r*.19,r:r*.145,teeth:10,angle:t*.17+.41},
  ];
  for(const [i,g] of gears.entries())if(!part||part===`gear${i}`)gear(ctx,g.x,g.y,g.r,g.teeth,g.angle,rgba(i%2?colors.cold:colors.warm,.38+energy*.22));
  if((!part||part==="sweep")&&(focused||energy>.02)){
    ring(ctx,cx,cy,r*1.045,rgba(colors.warm,(focused?.75:.25)+energy*.25),Math.max(1,r*.006));
    ring(ctx,cx,cy,r*1.065,rgba(colors.cold,.20+energy*.36),1);
  }
  if(!part||part==="sweep"){
  // Thin rotating gold sweep and constellations indicate active clockwork.
  ctx.strokeStyle=rgba(colors.warm,.26+energy*.33);ctx.lineWidth=Math.max(.8,r*.0047);
  ctx.beginPath();ctx.arc(cx,cy,r*1.165,t*.12,t*.12+Math.PI*.66);ctx.stroke();
  const sweep=polar(r*1.165,t*.12+Math.PI*.66+Math.PI*.5);
  ctx.fillStyle=rgba(colors.warm,.88);ctx.beginPath();ctx.arc(cx+sweep.x,cy+sweep.y,Math.max(1.7,r*.008),0,TAU);ctx.fill();
  }
  if(!part||part==="hour")drawHand(ctx,cx,cy,r*.46,angle.hour,colors.hour,Math.max(2,r*.014),r*.075);
  if(!part||part==="minute")drawHand(ctx,cx,cy,r*.65,angle.minute,colors.minute,Math.max(1.4,r*.007),r*.09);
  if(!part||part==="second"){
  drawHand(ctx,cx,cy,r*.81,angle.second,colors.second,Math.max(.85,r*.0034),r*.15);
  const tip=polar(r*.81,angle.second*Math.PI/180);
  ctx.fillStyle=rgba(colors.warm,.86);ctx.beginPath();ctx.arc(cx+tip.x,cy+tip.y,Math.max(1.8,r*.008),0,TAU);ctx.fill();
  }
  if(!part||part==="hub"){
  ring(ctx,cx,cy,r*.064,rgba(colors.cold,.68),1);
  ring(ctx,cx,cy,r*.04,rgba(colors.warm,.84),1.2);
  ctx.fillStyle=colors.hour;ctx.beginPath();ctx.arc(cx,cy,Math.max(2,r*.015),0,TAU);ctx.fill();
  }
  if((!part||part==="inscription")&&clock&&count){
    ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=rgba(colors.warm,.91);
    const size=Math.max(15,r*.18),year=String(clock.year);
    ctx.font=`500 ${size}px Georgia,serif`;
    ctx.shadowColor=rgba(colors.warm,light?.08:.21);ctx.shadowBlur=6;
    // Engrave the year inside the dial, below XII (at -.76r), rather than
    // outside the instrument or over the numeral. Only the final digit rolls.
    const yearY=cy-r*.51,roll=localNow-clock.targetMs;
    if(roll>=0&&roll<YEAR_ROLL_MS){
      const p=yearRollProgress(roll),ease=p*p*(3-2*p),prefix=year.slice(0,-1);
      const width=ctx.measureText(year).width,last=ctx.measureText(year.slice(-1)).width;
      const x=cx-width/2,dx=x+width-last;
      ctx.textAlign="left";ctx.fillText(prefix,x,yearY);
      ctx.save();ctx.beginPath();ctx.rect(dx-1,yearY-size*.65,last+2,size*1.3);ctx.clip();
      ctx.fillText(String(clock.year-1).slice(-1),dx,yearY-ease*size*1.3);
      ctx.fillText(year.slice(-1),dx,yearY+(1-ease)*size*1.3);ctx.restore();
      ctx.textAlign="center";
    }else ctx.fillText(year,cx,yearY);
    ctx.shadowBlur=0;
    ctx.fillStyle=rgba(colors.cold,.89);ctx.font=`600 ${Math.max(10,r*.043)}px system-ui,sans-serif`;
    ctx.fillText(mode==="time"?"HORA LOCAL":clock.preview?"PRÉVIA DA VIRADA":mode==="greeting"?"UMA NOVA ÓRBITA":"ATÉ MEIA-NOITE LOCAL",cx,cy+r*.29);
    ctx.fillStyle=colors.hour;
    const time=`${count.days?`${pad(count.days)}d `:""}${pad(count.hours)}:${pad(count.minutes)}:${pad(count.seconds)}`;
    ctx.font=`600 ${Math.max(14,r*.088)}px ui-monospace,monospace`;
    if(mode==="time")ctx.fillText(localClockFace(localNow,clock.zone).time,cx,cy+r*.42);
    else if(mode==="greeting"){
      const since=localNow-clock.targetMs,elapsed=since-GREETING_START_MS;
      if(elapsed>=0){
        const phase=greetingSequence(elapsed,animated,clock.year);
        const chars=Array.from(phase.text);
        const size=Math.max(14,r*.088),charWidth=ctx.measureText("M").width||size*.6;
        const maxChars=Math.floor(r*1.45/charWidth);
        const lines=greetingLineRanges(phase.text,maxChars);
        const widthsOfLines=lines.map(line=>(line.end-line.start)*charWidth);
        const width=Math.max(...widthsOfLines),left=cx-width/2,y=cy+r*.92;
        ctx.save();
        if(phase.beam){
          const cut=left+width*phase.wipe;
          ctx.beginPath();ctx.rect(cut,y-size*2,Math.max(0,left+width-cut),size*4);ctx.clip();
        }
        const glyphs=phase.moving?greetingGlyphs(phase.age,animated,phase.text):null;
        lines.forEach((line,row)=>{
          let x=cx-widthsOfLines[row]/2;
          const lineY=y+(row-(lines.length-1)/2)*size*1.2;
          ctx.textAlign="left";
          if(!glyphs){ctx.fillText(chars.slice(line.start,line.end).join(""),x,lineY);return;}
          for(let i=line.start;i<line.end;i++){
            const g=glyphs[i];
            ctx.save();ctx.globalAlpha=g.opacity;ctx.translate(x,lineY+g.y*size);ctx.scale(g.scale,g.scale);
            ctx.fillText(g.char,0,0);ctx.restore();x+=charWidth;
          }
        });
        ctx.restore();
        if(phase.beam){
          const cut=left+width*phase.wipe;
          ctx.save();ctx.shadowColor=rgba(colors.warm,1);ctx.shadowBlur=12;
          ctx.fillStyle=rgba(colors.warm,.9);ctx.fillRect(cut-1,y-size*lines.length*.65,2,size*lines.length*1.3);ctx.restore();
        }
      }
    }else ctx.fillText(time,cx,cy+r*.42);
    ctx.restore();
  }
}

export function skyClockLayout(w:number,h:number,compact=false){
  const mobile=w<600;
  const radius=mobile?Math.min(w*.48,h*.31):Math.min(w*.30,h*.405,compact?410:460);
  return {cx:w*(mobile?.50:.66),cy:h*(mobile?.39:.43),radius:Math.max(1,radius)};
}

/** The opened pocket clock is centered on both axes. Reserve space for the
 * outer 1.42r engraving and gears, including on narrow landscape screens.
 * The ambient sky intentionally keeps its separate, off-center composition. */
export function fullscreenClockLayout(w:number,h:number){
  return {cx:w/2,cy:h/2,radius:Math.max(1,Math.min(w/2.95,h/2.95,460))};
}

/** The orbital paths and their moving lights are part of the celestial clock.
 * The ambient scene can bend them with a gravitational pulse. */
export function paintClockOrbits(ctx:CanvasRenderingContext2D,stage:Stage,colors:SkyColors,t:number,
 warp:(x:number,y:number)=>{x:number;y:number}=(x,y)=>({x,y})){
  const {cx,cy,radius:r}=stage;
      // Orbit particles belong to the sky clock; a click bends their actual
      // paths and the neighboring stars rather than opening a panel.
      for(let k=0;k<4;k++){
        const tilt=-.36+k*.32,rx=r*(1.11+k*.18),ry=r*(.29+k*.125),a=t*(k===0?.31:k===1?-.19:k===2?.12:-.08)+k*2.1;
        ctx.lineWidth=.8;ctx.strokeStyle=rgba(k%2?colors.warm:colors.cold,.29);
        ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,tilt,0,TAU);ctx.stroke();
        const ox=Math.cos(a)*rx,oy=Math.sin(a)*ry;
        const x=cx+ox*Math.cos(tilt)-oy*Math.sin(tilt),y=cy+ox*Math.sin(tilt)+oy*Math.cos(tilt),p=warp(x,y);
        ctx.fillStyle=rgba(k%2?colors.warm:colors.cold,.95);ctx.beginPath();ctx.arc(p.x,p.y,1.7+k*.48,0,TAU);ctx.fill();
      }
}
