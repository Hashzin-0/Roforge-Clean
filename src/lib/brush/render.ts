import { drawChain } from "./chain";
import type { BrushStamp, BrushSettings } from "./engine";
import { BRUSH_PRESETS, type BuiltinBrushId } from "./presets";

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

// Coordinates are normalized to a unit stamp. Variants change geometry and density.
export function renderBuiltin(ctx: Ctx, id: BuiltinBrushId, variant: number, color: string) {
  const v = Math.max(0, Math.min(4, Math.floor(variant))), t = v / 4;
  let seed = 137 + v * 317 + BRUSH_PRESETS.findIndex(p => p[0] === id) * 101;
  const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const line = (points: number[][], width = 0.05, close = false, fill = false) => {
    if (!points.length) return;
    ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
    points.slice(1).forEach(([x,y]) => ctx.lineTo(x,y));
    if (close) ctx.closePath();
    ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (fill) ctx.fill(); else ctx.stroke();
  };
  const ellipse = (x: number, y: number, rx: number, ry: number, angle = 0, fill = true, width = 0.05) => {
    ctx.beginPath(); ctx.ellipse(x,y,Math.max(0.001,rx),Math.max(0.001,ry),angle,0,TAU);
    if (fill) ctx.fill(); else { ctx.lineWidth = width; ctx.stroke(); }
  };
  const curve = (points: number[], width: number, fill = false) => {
    ctx.beginPath(); ctx.moveTo(points[0], points[1]);
    ctx.bezierCurveTo(points[2],points[3],points[4],points[5],points[6],points[7]);
    ctx.lineWidth = width; ctx.lineCap = "round";
    if (fill) { ctx.closePath(); ctx.fill(); } else ctx.stroke();
  };
  const star = (x: number, y: number, radius: number, points: number, inner: number, angle = 0) => {
    line(Array.from({length: points * 2}, (_, i) => {
      const a = angle + i * Math.PI / points, r = radius * (i % 2 ? inner : 1);
      return [x + Math.cos(a)*r, y + Math.sin(a)*r];
    }), 0.03, true, true);
  };
  const dots = (count: number, radius: number, spread = 0.85) => {
    for (let i=0;i<count;i++) {
      const a=rand()*TAU, r=Math.sqrt(rand())*spread;
      ellipse(Math.cos(a)*r,Math.sin(a)*r,radius*(0.3+rand()*0.7),radius*(0.3+rand()*0.7));
    }
  };
  ctx.save();
  ctx.rotate((t-0.5)*0.3);
  ctx.transform(0.94-t*0.13, 0, (t-0.5)*0.18, 0.79+t*0.15, 0, 0);
  ctx.fillStyle=color; ctx.strokeStyle=color;
  const thickness = 0.035 + t * 0.08;
  switch (id) {
    case "soft": case "glow": case "watercolor": case "smoke": {
      const g=ctx.createRadialGradient(0,0,0,0,0,0.9);
      g.addColorStop(0,color); g.addColorStop(id === "glow" ? 0.12 : 0.25+t*0.3,color+"a0");
      g.addColorStop(1,color+"00"); ctx.fillStyle=g;
      ellipse(0,0,0.9,0.9*(0.55+t*0.45));
      if(id==="watercolor" || id==="smoke") {
        ctx.globalAlpha *= 0.2;
        for(let i=0;i<8;i++) ellipse((rand()-0.5)*0.9,(rand()-0.5)*0.8,0.16+t*0.12,0.13);
      }
      break;
    }
    case "round": ellipse(0,0,0.85,0.85); break;
    case "splatter": dots(18+v*13,0.025+t*0.035); break;
    case "ink": {
      const n=18+v*4;
      line(Array.from({length:n},(_,i)=>{const a=i/n*TAU,r=0.65+rand()*0.22;return [Math.cos(a)*r,Math.sin(a)*r];}),0.02,true,true);
      break;
    }
    case "chalk": case "charcoal": case "pencil": {
      const count=id==="pencil" ? 80+v*20 : 130+v*35;
      for(let i=0;i<count;i++){
        const a=rand()*TAU,r=Math.sqrt(rand())*0.8;
        ctx.globalAlpha=0.2+rand()*0.7;
        ellipse(Math.cos(a)*r,Math.sin(a)*r,0.012+rand()*0.035,0.01+rand()*(id==="pencil"?0.018:0.045));
      }
      break;
    }
    case "oil": case "marker": {
      ctx.rotate(-0.5+t*0.8);
      line([[-0.75,-0.4+t*0.15],[0.65,-0.4+t*0.15],[0.8,0.4-t*0.15],[-0.65,0.4-t*0.15]],0.03,true,true);
      if(id==="oil") {ctx.globalAlpha*=0.4; for(let i=0;i<9;i++) line([[-0.65,-0.36+i*0.085],[0.65,-0.36+i*0.085]],0.025);}
      break;
    }
    case "feather": {
      const width=[.34,.23,.45,.32,.39][v], sweep=[.14,.06,.10,.37,.19][v];
      const shape=[.85,.97,.66,.81,.71][v], count=[54,60,62,60,88][v];
      ctx.rotate(.63);
      const shaft=(u:number)=>({x:-.11+sweep*Math.sin(u*2.05)+u*.03,y:.88-u*1.83});
      const edge=(u:number,side:-1|1,mult=1)=>{
        const root=shaft(u),f=Math.max(0,Math.min(1,(u-.13)/.87));
        const gate=Math.sin(Math.PI*Math.pow(f,.82));
        const w=width*Math.pow(gate,shape)*(side===-1?.81:1.08);
        const tear=(v===4&&(u>.58&&u<.61||u>.73&&u<.76))?.72:1;
        return {x:root.x+w*side*mult*tear,y:root.y-w*(side===-1?.38:.52)};
      };
      const mixColor=(towards:string,q:number)=>{
        const src=/^#[0-9a-f]{6}$/i.test(color)?color.slice(1):"bd8858";
        const out=[0,2,4].map(i=>Math.round(parseInt(src.slice(i,i+2),16)*(1-q)+parseInt(towards.slice(i,i+2),16)*q));
        return "rgb("+out.join(",")+")";
      };
      const vaneShape=()=>{
        const start=shaft(.14);ctx.beginPath();ctx.moveTo(start.x,start.y);
        for(const side of [-1,1] as const){
          for(let i=0;i<=count;i++){
            const seq=side===-1?i:count-i,u=.14+seq/count*.86;
            const p=edge(u,side,.96+Math.sin(seq*2.57)*.027+Math.sin(seq*.43)*.021);
            ctx.lineTo(p.x,p.y);
          }
        }
        ctx.closePath();
      };
      ctx.save();
      const vane=ctx.createLinearGradient(-.5,.3,.49,-.3);
      vane.addColorStop(0,mixColor("291a20",.48));
      vane.addColorStop(.37,mixColor("e8b98a",.30));
      vane.addColorStop(.56,mixColor("fff2da",.45));
      vane.addColorStop(.84,mixColor("775442",.34));
      vane.addColorStop(1,mixColor("392c34",.32));
      ctx.fillStyle=vane;vaneShape();ctx.fill();ctx.clip();
      for(const side of [-1,1] as const){
        for(let i=0;i<count;i++){
          const u=.155+i/count*.837,jitter=(rand()-.5)*.005;
          const p=shaft(u+jitter),b=edge(u,side,.97+rand()*.035),dx=b.x-p.x,dy=b.y-p.y;
          ctx.globalAlpha=.23+rand()*.54;
          ctx.strokeStyle=i%6===0?mixColor("332634",.72):mixColor("fff0d9",.23+rand()*.54);
          curve([p.x,p.y,p.x+dx*.3,p.y+dy*.12,p.x+dx*.76,p.y+dy*.68,b.x,b.y],.005+rand()*.005);
          if(i%4===0&&u<.81){
            ctx.globalAlpha=.31;
            const r=edge(u+.011,side,.98);
            curve([p.x+dx*.55,p.y+dy*.36,p.x+dx*.73,p.y+dy*.5,r.x-dx*.08,r.y,r.x,r.y],.0044);
          }
        }
      }
      ctx.restore();
      // Fine free-standing down near the calamus.
      for(let i=0;i<18;i++){
        const f=.10+rand()*.19,p=shaft(f),side=i%2===0?-1:1,r=.035+rand()*.11;
        ctx.strokeStyle=mixColor("f5d2af",.45);ctx.globalAlpha=.16+rand()*.24;
        curve([p.x,p.y,p.x+side*r*.6,p.y-r*.12,p.x+side*r,p.y-r*.48,p.x+side*r*.94,p.y-r*.79],.006);
      }
      const foot=shaft(.02),mid=shaft(.43),tip=shaft(1);
      const quill=ctx.createLinearGradient(0,foot.y,0,tip.y);
      quill.addColorStop(0,mixColor("eed1aa",.73));quill.addColorStop(.27,mixColor("fff2d9",.7));
      quill.addColorStop(1,mixColor("ffffff",.18));
      ctx.fillStyle=quill;ctx.globalAlpha=.93;
      ctx.beginPath();ctx.moveTo(foot.x-.026,foot.y);
      ctx.quadraticCurveTo(mid.x-.014,mid.y,tip.x,tip.y);
      ctx.quadraticCurveTo(mid.x+.023,mid.y,foot.x+.022,foot.y);ctx.closePath();ctx.fill();
      break;
    }
    case "chain": {
      drawChain(ctx,[{x:-.86,y:.0,pressure:1},{x:.86,y:.0,pressure:1}],.48,v,color,1);
      break;
    }
    case "rope": {
      for(let k=0;k<3;k++) {
        const pts=Array.from({length:50},(_,i)=>{const x=-0.9+i*1.8/49;return [x,Math.sin(i/49*(3+v)*TAU+k*TAU/3)*0.22];});
        line(pts,thickness);
      } break;
    }
    case "stitch": {
      const n=4+v; for(let i=0;i<n;i++){const x=-0.85+i*1.7/n;line([[x,-0.18],[x+0.9/n,0.18]],thickness);}
      break;
    }
    case "ribbon": {
      const pts=Array.from({length:32},(_,i)=>{const x=-0.85+i*1.7/31;return [x,Math.sin(i/31*Math.PI*(1+v))*0.23];});
      line(pts,0.17+t*0.22); break;
    }
    case "lace": {
      const n=3+v;for(let i=0;i<n;i++) ellipse(-0.7+(i+0.5)*1.4/n,0,0.9/n,0.34,0,false,thickness*0.65);
      break;
    }
    case "leaf": case "petal": {
      const w=0.27+t*0.32;
      curve([-0.82,0.55,-0.72,-0.55,0.22,-0.85,0.83,-0.55],0.03,true);
      ctx.save();ctx.globalAlpha*=0.9;
      curve([-0.82,0.55,-0.25,0.8+w,0.7,0.35,0.83,-0.55],0.03,true);ctx.restore();
      if(id==="leaf"){ctx.strokeStyle="#000000";ctx.globalAlpha*=0.35;curve([-0.8,0.55,-0.2,0.15,0.2,-0.1,0.8,-0.53],0.025);}
      break;
    }
    case "grass": case "fur": {
      const n=id==="grass"?7+v*2:25+v*10;
      for(let i=0;i<n;i++){
        const x=-0.8+1.6*i/n, bend=(rand()-0.5)*(0.5+t*0.7);
        curve([x,0.78,x+bend*0.1,0.2,x+bend,-0.3,x+bend*0.8,-0.5-rand()*0.35],id==="grass"?thickness*0.6:0.025);
      } break;
    }
    case "flame": {
      const w=0.2+t*0.25;
      curve([0,0.85,-1,0.3,-w,-0.4,0.2,-0.9],0.03,true);
      curve([0,0.85,1,0.4,0.1,-0.35,0.2,-0.9],0.03,true);break;
    }
    case "frost": {
      for(let i=0;i<6;i++){
        const a=i*TAU/6,x=Math.cos(a),y=Math.sin(a);
        line([[0,0],[x*0.85,y*0.85]],thickness*0.7);
        for(const d of [0.4,0.65]) for(const side of [-1,1]){
          const b=a+side*(0.6+t*0.4);line([[x*d,y*d],[x*d+Math.cos(b)*0.22,y*d+Math.sin(b)*0.22]],0.035);
        }
      }break;
    }
    case "cloud": {
      for(let i=0;i<5+v;i++) ellipse(-0.6+i*1.2/(4+v),Math.sin(i*1.7)*0.16,0.22+t*0.09,0.24+rand()*0.22);
      break;
    }
    case "spark": case "star": {
      star(0,0,0.85, id==="star"?5+v:4, id==="star"?0.4+t*0.2:0.12+t*0.15,-Math.PI/2+t*0.3);
      if(id==="spark") {star(-0.65,0.55,0.14,4,0.2);star(0.68,-0.5,0.12,4,0.2);}
      break;
    }
    case "lightning":
      line([[-0.05,-0.9],[-0.65,0.12],[-0.06,0.05],[-0.26,0.9],[0.7,-0.2],[0.12,-0.1],[0.42,-0.9]],0.03,true,true);break;
    case "bubble":
      ellipse(0,0,0.8,0.8,0,false,thickness*0.6);
      ctx.globalAlpha*=0.55;ellipse(-0.3,-0.34,0.15+t*0.1,0.09,-0.7);break;
    case "confetti": {
      for(let i=0;i<4+v*2;i++){
        ctx.save();ctx.translate((rand()-0.5)*1.4,(rand()-0.5)*1.4);ctx.rotate(rand()*TAU);
        ctx.fillRect(-0.08,-0.15,0.16+t*0.08,0.3);ctx.restore();
      } break;
    }
    case "halftone": case "dots": case "grid": {
      const n=4+v;for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const px=-0.75+x*1.5/(n-1),py=-0.75+y*1.5/(n-1);
        if(id==="grid") {if(y===0)line([[px,-0.8],[px,0.8]],0.025);if(x===0)line([[-0.8,py],[0.8,py]],0.025);}
        else ellipse(px,py,(id==="halftone"?0.3*(x+1)/n:0.13)/Math.sqrt(n/4), (id==="halftone"?0.3*(x+1)/n:0.13)/Math.sqrt(n/4));
      }break;
    }
    case "circuit": {
      for(let i=0;i<3+v;i++){
        const y=-0.75+i*1.5/(2+v),end=(rand()-0.5)*0.7;
        line([[-0.85,y],[end-0.2,y],[end+0.1,y*0.55],[0.75,y*0.55]],0.035);
        ellipse(0.76,y*0.55,0.07,0.07,0,false,0.03);
      }break;
    }
    case "crack": {
      for(let i=0;i<3+v;i++){
        const a=i/(3+v)*TAU,pts=[[0,0]];
        for(let j=1;j<=4;j++){const r=j*0.2,b=a+(rand()-0.5)*0.6;pts.push([Math.cos(b)*r,Math.sin(b)*r]);}
        line(pts,thickness*0.6);
      }break;
    }
    case "scale": {
      const n=3+v;for(let row=0;row<3;row++)for(let i=0;i<n;i++){
        const x=-0.75+(i+0.5*(row%2))*1.5/n,y=-0.55+row*0.5;
        curve([x-0.75/n,y,x-0.65/n,y+0.55,x+0.65/n,y+0.55,x+0.75/n,y],0.035);
      }break;
    }
  }
  ctx.restore();
}

const stampCache = new Map<string, HTMLCanvasElement>();
function builtinImage(id: BuiltinBrushId, variant: number, color: string) {
  const key = id + ":" + variant + ":" + color;
  const cached = stampCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = 192; canvas.height = 192;
  const ctx = canvas.getContext("2d");
  if (ctx) { ctx.translate(96,96); ctx.scale(94,94); renderBuiltin(ctx,id,variant,color); }
  if (stampCache.size >= 256) stampCache.delete(stampCache.keys().next().value!);
  stampCache.set(key,canvas);
  return canvas;
}

export function drawBrushStamp(ctx: Ctx, stamp: BrushStamp, settings: BrushSettings, images: HTMLImageElement[]) {
  const size=settings.size*stamp.scale*(settings.pressure ? Math.max(0.15,stamp.pressure) : 1);
  ctx.save();ctx.translate(stamp.x,stamp.y);ctx.rotate(stamp.angle*Math.PI/180);ctx.globalAlpha=settings.opacity;
  if(settings.preset==="custom"){
    const image=images[stamp.variant];
    if(image?.complete && image.naturalWidth){
      const ratio=image.naturalWidth/image.naturalHeight,w=ratio>=1?size:size*ratio,h=ratio>=1?size/ratio:size;
      ctx.drawImage(image,-w/2,-h/2,w,h);
    }
  } else {
    ctx.drawImage(builtinImage(settings.preset,stamp.variant,settings.color),-size/2,-size/2,size,size);
  }
  ctx.restore();
}
