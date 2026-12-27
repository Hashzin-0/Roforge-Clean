import type { BuiltinBrushId } from "./presets";

const TAU = Math.PI * 2;
const natural = new Set<BuiltinBrushId>(["leaf", "petal", "flame", "frost", "bubble", "grass", "fur", "cloud", "smoke", "watercolor"]);
export const isNaturalStamp = (id: BuiltinBrushId) => natural.has(id);

function tint(color: string, target: string, weight: number) {
  const base = /^#[a-f0-9]{6}$/i.test(color) ? color.slice(1) : "a49887";
  const rgb = [0, 2, 4].map(i => Math.round(parseInt(base.slice(i, i+2),16)*(1-weight)+parseInt(target.slice(i,i+2),16)*weight));
  return "rgb("+rgb.join(",")+")";
}

export function drawNaturalStamp(ctx: CanvasRenderingContext2D, id: BuiltinBrushId, v: number, color: string, rand: () => number) {
  const dark = (q: number) => tint(color, "161827", q);
  const light = (q: number) => tint(color, "fff6e0", q);
  const ellipse = (x:number,y:number,rx:number,ry:number,angle=0) => {
    ctx.beginPath(); ctx.ellipse(x,y,rx,ry,angle,0,TAU);
  };
  const stroke = (width:number, paint:string, alpha=1) => {
    ctx.lineCap="round"; ctx.lineJoin="round"; ctx.lineWidth=width;
    ctx.strokeStyle=paint; ctx.globalAlpha=alpha; ctx.stroke();
  };
  const fill = (paint:string|CanvasGradient, alpha=1) => {
    ctx.fillStyle=paint; ctx.globalAlpha=alpha; ctx.fill();
  };
  ctx.save();
  try {
    if (id==="leaf" || id==="petal") {
      // The stem/base is at the bottom. Every vein terminates on its own side.
      ctx.rotate(Math.PI/4);
      const petal=id==="petal", w=[.49,.27,.69,.48,.59][v], curve=v===3?.27:.04, tip=petal?-.74:-.94;
      const profile=(u:number)=>Math.pow(Math.sin(Math.PI*u),petal?.69:.86)*(petal?.6+.6*u:1.07-.2*u);
      const mid=(u:number)=>({x:curve*Math.sin(u*2.2),y:.77+(tip-.77)*u});
      const edge=(u:number,side:number)=>{
        const c=mid(u), r=profile(u)*w*(side===1?.93:1.06);
        return {x:c.x+side*r,y:c.y-(petal?.10:.26)*r};
      };
      const body=ctx.createLinearGradient(-w,.18,w,-.16);
      body.addColorStop(0,dark(.58));body.addColorStop(.32,light(.10));body.addColorStop(.55,light(.31));body.addColorStop(1,dark(.3));
      const base=mid(0);
      ctx.beginPath();ctx.moveTo(base.x,base.y);
      for (const side of [-1,1]) for (let i=1;i<=56;i++) {
        const u=side===-1?i/56:1-i/56, p=edge(u,side), tooth=!petal&&v===4?1-.082*(i%3===1?1:0):1;
        ctx.lineTo(mid(u).x+(p.x-mid(u).x)*tooth,p.y);
      }
      ctx.closePath();fill(body);ctx.save();ctx.clip();
      const n=petal?19:v===4?16:10;
      for(const side of [-1,1]) for(let j=1;j<n;j++){
        const u=.04+j/n*.81, a=mid(petal?.025+j*.008:u), b=edge(Math.min(.98,u+(petal?.16:.11)),side);
        ctx.beginPath();ctx.moveTo(a.x,a.y);
        ctx.bezierCurveTo(a.x+(b.x-a.x)*.54,a.y-.11,b.x*.87,b.y+.10,b.x,b.y);
        stroke((petal?.006:.013)*(1-u*.48),j%3===0?dark(.55):light(.68),petal?.29:.56);
      }
      ctx.restore();
      const end=mid(1);
      ctx.beginPath();ctx.moveTo(base.x,petal?base.y:.97);ctx.quadraticCurveTo(curve*.35,.03,end.x,end.y+.045);
      stroke(petal?.012:.022,petal?light(.62):dark(.35),.87);
      if(!petal){ctx.translate(.009,0);ctx.strokeStyle=light(.55);ctx.lineWidth=.007;ctx.stroke();}
      return;
    }
    if(id==="bubble") {
      const r=.69+v*.026;
      const film=ctx.createRadialGradient(-.23,-.3,r*.12,0,0,r);
      film.addColorStop(0,"rgba(255,255,255,.08)");film.addColorStop(.74,"rgba(255,255,255,.02)");
      film.addColorStop(.91,tint(color,"6259e1",.62));film.addColorStop(1,tint(color,"bdefff",.64));
      ellipse(0,0,r,r);fill(film,.64);
      const rim=ctx.createLinearGradient(-r,-r,r,r);
      rim.addColorStop(0,"#e9ffff");rim.addColorStop(.28,tint(color,"86b5ff",.72));rim.addColorStop(.53,tint(color,"ed79b2",.77));rim.addColorStop(.76,tint(color,"b6edbf",.6));rim.addColorStop(1,"#effcff");
      ctx.lineWidth=.024;ctx.strokeStyle=rim;ctx.globalAlpha=.89;ctx.stroke();
      for(const [start,end,width,opacity] of [[3.65,4.65,.037,.88],[.6,1.09,.026,.62],[4.8,4.95,.027,.56]]){
        ctx.beginPath();ctx.arc(0,0,r*.87,start,end);stroke(width,"#ffffff",opacity);
      }
      return;
    }
    if(id==="flame") {
      const lean=[.18,-.04,.26,-.34,.07][v];
      const stack=ctx.createLinearGradient(0,.78,0,-.93);
      stack.addColorStop(0,tint(color,"fff6c4",.85));stack.addColorStop(.3,light(.46));stack.addColorStop(.65,color);stack.addColorStop(1,tint(color,"a62919",.68));
      ctx.beginPath();ctx.moveTo(-.08,.78);
      ctx.bezierCurveTo(-.76,.68,-.64,.22,-.47,-.25);
      ctx.bezierCurveTo(-.45,.01,-.29,.09,-.31,-.14);
      ctx.bezierCurveTo(-.45,-.48,lean+.19,-.48,lean,-.95);
      ctx.bezierCurveTo(lean+.49,-.59,.23,-.26,.38,-.11);
      ctx.bezierCurveTo(.49,-.08,.56,-.23,.53,-.39);
      ctx.bezierCurveTo(.88,.2,.52,.82,-.08,.78);ctx.closePath();fill(stack,.96);
      ctx.beginPath();ctx.moveTo(-.13,.71);ctx.bezierCurveTo(-.52,.52,-.21,.24,-.09,-.24);
      ctx.bezierCurveTo(-.01,.14,.45,.19,.31,.53);ctx.quadraticCurveTo(.18,.77,-.13,.71);fill(light(.83),.82);
      return;
    }
    if(id==="frost") {
      for(let j=0;j<6;j++){
        ctx.save();ctx.rotate(j*TAU/6);
        ctx.beginPath();ctx.moveTo(-.036,.01);ctx.lineTo(-.056,-.66);ctx.lineTo(0,-.92);ctx.lineTo(.06,-.66);ctx.lineTo(.033,.01);ctx.closePath();
        const ice=ctx.createLinearGradient(-.07,0,.075,0);ice.addColorStop(0,dark(.44));ice.addColorStop(.48,light(.91));ice.addColorStop(1,light(.26));fill(ice,.92);
        for(let k=0;k<2+(v===4?1:0);k++)for(const side of [-1,1]){
          const y=-.32-k*.16,x=side*(.22-k*.032);
          ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(x,y-.14-k*.02);stroke(.030,light(.58),.82);
        }
        ctx.restore();
      }
      return;
    }
    if(id==="grass"||id==="fur"){
      const grass=id==="grass", n=grass?16+v*4:51+v*8;
      for(let i=0;i<n;i++){
        const x=(rand()-.5)*1.33,y=(rand()-.5)*.59+.34, h=(.4+rand()*.91)*(grass?1:.59);
        const bend=grass?(rand()-.3)*.59:.24+rand()*.39,w=(grass?.041:.012)*(1+rand()*.6);
        const tipX=x+bend, tipY=y-h;
        ctx.beginPath();ctx.moveTo(x-w,y);
        ctx.quadraticCurveTo(x-bend*.12,y-h*.69,tipX,tipY);
        ctx.quadraticCurveTo(x+bend*.47,y-h*.49,x+w,y);ctx.closePath();
        const strand=ctx.createLinearGradient(x,y,tipX,tipY);
        strand.addColorStop(0,dark(.61));strand.addColorStop(.62,rand()<.5?color:light(.27));strand.addColorStop(1,light(.6));fill(strand,.65+rand()*.29);
      }
      return;
    }
    if(id==="watercolor"){
      const perimeter=Array.from({length:56},(_,i)=> {
        const a=i/56*TAU,r=.75+.025*Math.sin(a*9+v)+.048*Math.cos(a*4-v)+.072*(rand()-.5);
        return [Math.cos(a)*r,Math.sin(a)*r*.87] as const;
      });
      ctx.beginPath();perimeter.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
      const wash=ctx.createRadialGradient(-.15,.04,.01,0,0,.84);
      wash.addColorStop(0,light(.55));wash.addColorStop(.42,color);wash.addColorStop(.8,light(.19));wash.addColorStop(1,dark(.48));fill(wash,.42);
      stroke(.022,dark(.38),.35);ctx.clip();
      for(let i=0;i<85;i++){
        const x=(rand()-.5)*1.7,y=(rand()-.5)*1.52,r=.009+rand()*.03;
        ellipse(x,y,r*1.3,r);fill(i%3===0?light(.82):dark(.19),.065+rand()*.12);
      }
      return;
    }
    // Soft puffs with different arrangements for a cumulus cloud and rising smoke.
    const smoke=id==="smoke", n=smoke?9+v:11+v*2;
    for(let i=0;i<n;i++){
      const t=i/(n-1), x=smoke?.28*Math.sin(t*5+v*.44)+(rand()-.5)*.23:(rand()-.5)*1.04,
        y=smoke?.70-t*1.31:(rand()-.5)*.46-.32*(1-Math.abs(x)),r=smoke?.17+t*.27:.27+rand()*.2;
      const puff=ctx.createRadialGradient(x-r*.18,y-r*.26,0,x,y,r);
      puff.addColorStop(0,light(smoke?.43:.79));puff.addColorStop(.28,smoke?light(.20):light(.56));
      puff.addColorStop(.53,smoke?color:light(.30));puff.addColorStop(1,"transparent");
      ellipse(x,y,r,r);fill(puff,smoke?.19:.59);
    }
  } finally {ctx.restore();}
}
