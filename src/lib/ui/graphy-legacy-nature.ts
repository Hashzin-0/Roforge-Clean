import type { FireRaster } from "./graphy-fire-renderer";
import { variantRaster, clamp, smooth, shapeHash, shapeNoise, type VariantSlot, type VariantPixel } from "./graphy-variant-kernel";

type RGB = readonly [number, number, number];
type Mineral = "earth" | "wood" | "stone" | "sand";
type Botanical = "plantVines" | "plantBranches" | "plantFlowers" | "plantHedge" | "plantMoss" | "plantRoots";
type RockForm = "clods" | "fissures" | "strata" | "granules" | "veins" | "pits" |
  "rings" | "knots" | "fibres" | "bark" | "ripple" | "dunes" | "wash";
type SurfaceProfile = { form: RockForm; dark: RGB; mid: RGB; light: RGB; scale: number; amp: number; axis: number; relief: number };
const soil: Record<Mineral, readonly SurfaceProfile[]> = {
  earth: [
    {form:"clods",dark:[48,27,16],mid:[126,81,47],light:[193,150,99],scale:13,amp:.024,axis:.4,relief:.80},
    {form:"fissures",dark:[53,31,23],mid:[151,79,49],light:[218,154,109],scale:8,amp:.018,axis:0,relief:.84},
    {form:"strata",dark:[60,35,20],mid:[148,97,55],light:[226,178,112],scale:15,amp:.019,axis:1.52,relief:.67},
    {form:"granules",dark:[39,27,18],mid:[106,81,47],light:[173,142,92],scale:25,amp:.031,axis:.4,relief:.60},
    {form:"clods",dark:[26,21,15],mid:[74,54,38],light:[140,112,83],scale:7,amp:.019,axis:1.1,relief:1.12},
    {form:"pits",dark:[82,50,29],mid:[166,116,78],light:[227,196,145],scale:23,amp:.033,axis:.9,relief:.72},
  ],
  wood: [
    {form:"knots",dark:[60,31,13],mid:[157,88,35],light:[238,181,107],scale:19,amp:.013,axis:.11,relief:.55},
    {form:"fibres",dark:[48,30,17],mid:[131,88,49],light:[207,170,115],scale:35,amp:.012,axis:-.72,relief:.44},
    {form:"rings",dark:[59,31,15],mid:[160,99,49],light:[240,195,131],scale:14,amp:.024,axis:.88,relief:.57},
    {form:"bark",dark:[36,24,15],mid:[101,66,35],light:[167,127,82],scale:12,amp:.032,axis:.10,relief:.92},
    {form:"fibres",dark:[76,40,23],mid:[165,100,59],light:[238,186,129],scale:23,amp:.015,axis:1.1,relief:.26},
    {form:"bark",dark:[43,42,34],mid:[114,111,90],light:[203,193,159],scale:25,amp:.026,axis:-.39,relief:.77},
  ],
  stone: [
    {form:"fissures",dark:[32,35,39],mid:[101,109,113],light:[189,187,175],scale:9,amp:.023,axis:.3,relief:.9},
    {form:"veins",dark:[69,66,65],mid:[173,164,148],light:[242,237,219],scale:9,amp:.012,axis:.8,relief:.35},
    {form:"strata",dark:[41,45,50],mid:[94,106,111],light:[169,183,185],scale:15,amp:.028,axis:1.33,relief:.88},
    {form:"granules",dark:[29,31,34],mid:[106,112,123],light:[218,215,210],scale:31,amp:.016,axis:.32,relief:.66},
    {form:"pits",dark:[57,46,35],mid:[147,132,103],light:[219,207,171],scale:15,amp:.034,axis:1.3,relief:.85},
    {form:"clods",dark:[29,33,31],mid:[79,99,88],light:[171,185,163],scale:7,amp:.027,axis:-.7,relief:1.02},
  ],
  sand: [
    {form:"ripple",dark:[97,63,32],mid:[196,145,83],light:[249,220,162],scale:10,amp:.022,axis:.13,relief:.6},
    {form:"wash",dark:[74,57,41],mid:[154,126,88],light:[222,206,155],scale:15,amp:.017,axis:.88,relief:.46},
    {form:"dunes",dark:[95,56,23],mid:[198,124,49],light:[249,198,125],scale:5,amp:.031,axis:-.74,relief:.66},
    {form:"granules",dark:[124,86,49],mid:[208,166,100],light:[252,228,180],scale:33,amp:.026,axis:.44,relief:.84},
    {form:"ripple",dark:[138,117,82],mid:[217,201,158],light:[255,247,214],scale:18,amp:.014,axis:1.32,relief:.43},
    {form:"granules",dark:[26,27,28],mid:[69,71,68],light:[153,145,119],scale:27,amp:.024,axis:.87,relief:.65},
  ],
};
const mix = (a: RGB,b: RGB,t:number): [number, number, number] => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const palette = (p: SurfaceProfile,t:number): RGB => t<.5?mix(p.dark,p.mid,clamp(t*2)):mix(p.mid,p.light,clamp(t*2-1));
const tau=Math.PI*2;
const n=(x:number,y:number)=>shapeNoise(x,y)-.5;
function fb(x:number,y:number){return n(x,y)*.65+n(x*2.17+11,y*2.17-7)*.26+n(x*4.13-9,y*4.13+17)*.09;}

/** Anisotropic cells, inspired by Peytavie et al.'s rock-pile work.
 * The difference of Euclidean distances approximates a fissure rather
 * than painting isolated hexagons or an identical stamp per fragment. */
function cells(x:number,y:number,seed:number) {
  const a=Math.floor(x),b=Math.floor(y);
  let nearest=1e5,second=1e5,tone=0,px=0,py=0;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const u=a+i,v=b+j,dx=u+.16+.68*shapeHash(u+seed,v)-x,dy=v+.16+.68*shapeHash(u-97,v+seed)-y;
    const e=dx*dx+dy*dy;
    if(e<nearest){second=nearest;nearest=e;tone=shapeHash(u+19,v+43);px=dx;py=dy;}
    else if(e<second)second=e;
  }
  return {edge:Math.sqrt(second)-Math.sqrt(nearest),r:Math.sqrt(nearest),tone,px,py};
}
function mineralRaster(base:FireRaster,id:Mineral,slot:VariantSlot,size:number):FireRaster{
  const p=soil[id][slot-1],seed=slot*37+id.length*13;
  const c=Math.cos(p.axis),s=Math.sin(p.axis);
  // Inverse remapping changes the real material silhouette. Larger fields
  // change macro-shape, small bands create edge weathering/grain.
  const warp=(x:number,y:number,u:number,v:number):[number,number]=>{
    const a=c*u+s*v,b=-s*u+c*v;
    const coarse=n(a*(p.form==="dunes"?4:10)+seed,b*9);
    const fine=n(a*31,b*32+seed);
    let dx=coarse*.62+fine*.29,dy=n(a*9+11,b*15+seed)*.64+n(a*37,b*35-17)*.2;
    if(p.form==="strata"||p.form==="bark"||p.form==="fibres"){
      dx=n(a*25,b*5+seed)*.9;dy=n(a*6,b*14+seed)*.45;
    }else if(p.form==="ripple"||p.form==="dunes"||p.form==="wash"){
      dy=Math.sin((a*p.scale+fb(a*4,b*4)*1.9)*tau)*.21+coarse*.55;
    }else if(p.form==="rings"||p.form==="knots"){
      dx+=Math.sin((a*4+b*.6)*tau)*.16;dy+=Math.sin((a*.4+b*3)*tau)*.13;
    }
    return [x+(c*dx-s*dy)*size*p.amp*2,y+(s*dx+c*dy)*size*p.amp*2];
  };
  const shade=(q:VariantPixel):[number,number,number,number]=>{
    const a=c*q.u+s*q.v,b=-s*q.u+c*q.v;
    const grain=shapeHash(q.x+seed,q.y)-.5;
    const war=fb(a*5+seed,b*5),edge=1-smooth(q.d/Math.max(1,size*.032));
    const shadeEdge=(-q.nx*.30-q.ny*.62)*p.relief*edge;
    let light=.5,alpha=q.a;
    const tint=0;
    switch(p.form){
      case "clods":case "fissures":{
        // Fractures are a separate channel from the broad cell faces.
        const v=cells(a*p.scale+war*1.1,b*p.scale*(id==="earth"?1:.76)+war*.5,seed);
        const crack=1-smooth((v.edge-.025)/.15);
        const lip=Math.exp(-((v.edge-.17)**2)*70);
        light=.44+v.tone*.25+(v.px*.2+v.py*.29)*p.relief-crack*(p.form==="fissures"?.42:.31)+lip*.13+grain*.18;
        if(q.d<Math.max(1,size*.012)&&crack>.82)alpha*=.68;
        break;}
      case "strata":{
        const phase=(a*p.scale+war*1.28+b*.17)*tau;
        const ridge=Math.sin(phase),lamina=Math.sin(phase*2.19+.8);
        light=.48+ridge*.23*p.relief+lamina*.073+war*.21+grain*.12;
        if(ridge<-.91)light-=.18;
        break;}
      case "granules":{
        const v=cells(a*p.scale+war*.55,b*p.scale+war*.34,seed);
        const rough=(v.px*.3+v.py*.43)*p.relief;
        light=.45+v.tone*.25+rough+(grain*.22)-(.10*(1-smooth(v.edge/.14)));
        if(id==="stone"&&v.tone>.92)light+=.2;
        break;}
      case "veins":{
        const domain=fb(a*4,b*4+seed);
        const vein=Math.abs(Math.sin((a*3+domain*1.9+b*.58)*tau));
        const fork=Math.abs(Math.sin((a*5.4+fb(a*8,b*8)*1.6-b*.36)*tau));
        light=.53+war*.17+grain*.065;
        if(vein<.29)light-=.28*(1-smooth(vein/.29));
        if(fork<.25&&vein<.58)light+=.20*(1-smooth(fork/.25));
        break;}
      case "pits":{
        const v=cells(a*p.scale,b*p.scale,seed);
        const depth=(1-smooth(v.r/.44))*(v.tone>.46?1:.3);
        light=.58+war*.24+grain*.15-.36*depth*p.relief+v.py*.28*depth;
        if(q.d<Math.max(1,size*.009)&&depth>.8)alpha*=.6;
        break;}
      case "knots":case "rings":{
        // Scalar growth fronts with a local elliptical disturbance around
        // each knot; based on the growth-field principle of Procedural Knots.
        const block=Math.floor(a/.58),kx=(block+.22+.4*shapeHash(block,seed))*.58;
        const ky=(shapeHash(block,seed+1)-.2)*1.15;
        const dx=(a-kx)*1.7,dy=(b-ky)*.62,rad=Math.hypot(dx,dy);
        const node=Math.exp(-rad*rad*17);
        const rings=p.form==="rings"?Math.hypot(a-kx,b-ky*.74):a+node*(rad-.14)*.75;
        const phase=(rings*p.scale+war*.8)*tau;
        const late=Math.pow(.5+.5*Math.cos(phase),6);
        const pores=n(a*75,b*10+seed);
        light=.65-late*.25-node*.12+Math.sin(phase)*.13+pores*.18+grain*.065;
        break;}
      case "fibres":case "bark":{
        const bend=fb(a*7,b*4+seed)*.27;
        const fibres=n((a+bend)*p.scale*2.7,b*5+seed);
        const grainline=Math.sin((a+bend)*p.scale*tau);
        const split=Math.abs(n(a*p.scale*1.65+bend*2,b*4));
        light=.54+fibres*.39+grainline*.16+grain*.06;
        if(p.form==="bark"){
          const furrow=1-smooth(split/.15);
          light-=furrow*.33;light+=n((a+bend)*42,b*13)*.23;
          if(q.d<Math.max(1,size*.013)&&furrow>.91)alpha*=.56;
        }
        break;}
      case "ripple":case "dunes":case "wash":{
        // Coherent wind/water-formed crests, curved and interrupted with
        // low-frequency bedforms. Micro-particles are subordinate to shape.
        const ph=(a*p.scale+fb(a*2,b*4)*2.3+b*.12)*tau;
        const asym=Math.sin(ph)+.27*Math.sin(ph*2+.8);
        const coverage=.44+.56*smooth(.5+fb(a*4+seed,b*3)*1.8);
        light=.61+asym*coverage*.19*p.relief+war*.18+grain*(p.form==="wash"?.15:.26);
        if(p.form==="wash")light+=Math.pow(Math.max(0,Math.cos(ph)),9)*.13;
        break;}
    }
    const old=(q.r*.2126+q.g*.7152+q.b*.0722)/255;
    light+=shadeEdge+(old-.48)*.14;
    const rgb=palette(p,clamp(light+tint));
    return [rgb[0],rgb[1],rgb[2],alpha];
  };
  return variantRaster(base,size,{warp,shade});
}

type GrowthProfile={bend:number;width:number;angle:number;stride:number;forks:number;length:number;leaf:number;hue:number;palette:readonly [RGB,RGB,RGB]};
const greens:readonly [RGB,RGB,RGB]=[[23,53,25],[63,125,43],[185,220,106]];
const olive:readonly [RGB,RGB,RGB]=[[34,50,16],[100,135,48],[207,214,112]];
const pine:readonly [RGB,RGB,RGB]=[[17,39,34],[45,92,66],[126,181,112]];
const autumn:readonly [RGB,RGB,RGB]=[[66,36,20],[135,90,42],[220,174,84]];
const silverLeaf:readonly [RGB,RGB,RGB]=[[32,58,47],[99,142,117],[199,225,179]];
const roots:readonly [RGB,RGB,RGB]=[[39,25,16],[113,73,41],[202,154,94]];
const paleRoots:readonly [RGB,RGB,RGB]=[[60,43,29],[149,117,77],[233,201,154]];
const grow=(bend:number,width:number,angle:number,stride:number,forks:number,length:number,leaf:number,hue:number,palette:GrowthProfile["palette"]):GrowthProfile=>({bend,width,angle,stride,forks,length,leaf,hue,palette});
const plants:Record<Botanical,readonly GrowthProfile[]>={
  plantVines:[
    grow(.024,1,.76,.09,1,.11,.063,0,greens),
    grow(.041,.8,1.15,.10,2,.14,.047,0,olive),
    grow(.017,1.2,.54,.065,1,.10,.076,0,silverLeaf),
    grow(.055,.74,1.3,.122,2,.16,.045,0,pine),
    grow(.027,1.14,.62,.075,2,.08,.085,0,autumn),
    grow(.043,.95,.91,.084,1,.145,.052,0,greens),
  ],
  plantBranches:[
    grow(.018,1.35,.66,.13,2,.13,.035,0,roots),
    grow(.034,.8,1.22,.105,3,.145,.025,0,paleRoots),
    grow(.045,1.2,.9,.14,2,.155,.042,0,autumn),
    grow(.022,.9,.5,.12,1,.105,.065,0,pine),
    grow(.053,1.05,1.15,.145,3,.16,.032,0,olive),
    grow(.028,.85,.76,.12,2,.12,.054,0,silverLeaf),
  ],
  plantFlowers:[
    grow(.018,.9,.76,.11,1,.105,.04,0,greens),
    grow(.028,1.1,1.1,.14,2,.135,.05,1,olive),
    grow(.046,.85,1.27,.13,1,.14,.043,2,pine),
    grow(.026,.84,.66,.10,2,.09,.067,3,silverLeaf),
    grow(.04,1.04,.95,.135,2,.125,.047,4,greens),
    grow(.022,.92,1.22,.115,3,.115,.045,5,olive),
  ],
  plantHedge:[
    grow(.015,1.25,.86,.074,2,.055,.065,0,greens),
    grow(.027,.84,1.05,.08,3,.085,.042,0,pine),
    grow(.023,.95,.60,.07,2,.065,.053,0,silverLeaf),
    grow(.043,1.03,1.3,.093,2,.09,.057,0,olive),
    grow(.019,1.25,.66,.073,1,.08,.072,0,autumn),
    grow(.035,.84,1.17,.064,3,.07,.049,0,greens),
  ],
  plantMoss:[
    grow(.013,.74,.95,.06,2,.035,.025,0,olive),
    grow(.022,.64,1.18,.055,3,.049,.018,0,pine),
    grow(.032,.86,.76,.071,2,.057,.032,0,greens),
    grow(.017,.55,1.1,.052,3,.047,.021,0,silverLeaf),
    grow(.024,.77,.58,.077,3,.065,.024,0,autumn),
    grow(.036,.80,1.34,.065,2,.05,.036,0,olive),
  ],
  plantRoots:[
    grow(.025,.95,.8,.135,2,.11,0,0,roots),
    grow(.04,.72,1.17,.12,3,.13,0,0,paleRoots),
    grow(.028,1.3,.66,.16,2,.095,0,0,autumn),
    grow(.051,.84,1.26,.12,3,.14,0,0,roots),
    grow(.019,.55,.54,.095,3,.10,0,0,paleRoots),
    grow(.06,1.02,1.36,.15,2,.155,0,0,autumn),
  ],
};
type Point={x:number;y:number};
const rgbCSS=(c:RGB)=>`rgb(${Math.round(c[0])} ${Math.round(c[1])} ${Math.round(c[2])})`;
function growthCurve(ctx:CanvasRenderingContext2D,a:Point,b:Point,z:Point,r:number,p:GrowthProfile,brown:boolean){
  const dx=z.x-a.x,dy=z.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
  // Taper through both sides of a curved segment. Two unequal control
  // widths avoid cylindrical straight sticks and meet at a living apex.
  ctx.beginPath();ctx.moveTo(a.x+nx*r,a.y+ny*r);
  ctx.quadraticCurveTo(b.x+nx*r*.63,b.y+ny*r*.63,z.x,z.y);
  ctx.quadraticCurveTo(b.x-nx*r*.37,b.y-ny*r*.37,a.x-nx*r,a.y-ny*r);
  ctx.closePath();
  const g=ctx.createLinearGradient(b.x+nx*r,b.y+ny*r,b.x-nx*r,b.y-ny*r);
  g.addColorStop(0,rgbCSS(brown?paleRoots[1]:p.palette[2]));g.addColorStop(.44,rgbCSS(brown?roots[1]:p.palette[1]));
  g.addColorStop(1,rgbCSS(brown?roots[0]:p.palette[0]));ctx.fillStyle=g;ctx.fill();
}
function at(a:Point,b:Point,z:Point,t:number):Point{return {x:(1-t)**2*a.x+2*t*(1-t)*b.x+t*t*z.x,y:(1-t)**2*a.y+2*t*(1-t)*b.y+t*t*z.y};}
/** Per-organ curvature, asymmetric expansion, and a continuous vascular
 * midrib. This is a small botanical construction, not stamping emoji.
 * Inspired by positional L-systems and Alsweis' leaf contour/venation. */
function lamina(ctx:CanvasRenderingContext2D,o:Point,angle:number,l:number,w:number,p:GrowthProfile,seed:number){
  const cv=(shapeHash(seed,21)-.5)*w*.65,wd=w*(.7+shapeHash(seed,39)*.6),neck=shapeHash(seed,80)*.2;
  ctx.save();ctx.translate(o.x,o.y);ctx.rotate(angle);
  const g=ctx.createLinearGradient(0,-wd,0,wd);
  g.addColorStop(0,rgbCSS(mix(p.palette[1],p.palette[2],.62+shapeHash(seed,86)*.36)));
  g.addColorStop(.48,rgbCSS(p.palette[1]));g.addColorStop(.52,rgbCSS(mix(p.palette[1],p.palette[0],.28)));g.addColorStop(1,rgbCSS(p.palette[0]));
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,0);
  ctx.bezierCurveTo(l*(.22+neck),-wd,l*.63,-wd*.75+cv,l,cv);
  ctx.bezierCurveTo(l*.72,wd*.65+cv,l*.18,wd*.81,0,0);ctx.fill();
  if(l>4){
    ctx.lineWidth=Math.max(.35,l*.035);ctx.strokeStyle=rgbCSS(mix(p.palette[1],p.palette[2],.52));
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(l*.55,cv*.12,l*.95,cv*.94);
    for(let k=1;k<=3;k++){const t=k*.2,x=t*l;ctx.moveTo(x,cv*t);ctx.quadraticCurveTo(x+l*.12,-wd*.13,x+l*.23,-wd*(.61-.08*k));ctx.moveTo(x,cv*t);ctx.quadraticCurveTo(x+l*.07,wd*.21,x+l*.22,wd*(.54-.07*k));}
    ctx.stroke();
  }
  ctx.restore();
}
const flowerPalette:readonly (readonly [RGB,RGB,RGB])[]=[
  [[142,48,83],[232,112,149],[255,233,238]],[[117,66,31],[238,153,58],[255,243,156]],
  [[71,44,128],[138,99,202],[242,213,255]],[[136,101,64],[233,221,181],[255,254,232]],
  [[112,31,54],[197,64,92],[255,177,186]],[[77,47,100],[173,116,186],[244,224,246]],
];
function blossom(ctx:CanvasRenderingContext2D,o:Point,r:number,p:GrowthProfile,seed:number){
  const pal=flowerPalette[p.hue],num=3+p.hue%4,turn=shapeHash(seed,17)*tau;
  ctx.save();ctx.translate(o.x,o.y);ctx.rotate(turn);
  // Unequal petal rest lengths produce organic silhouette and fold
  // direction, inspired by surface-growth flower-opening research.
  for(let k=0;k<num;k++){
    ctx.save();ctx.rotate(k*tau/num+(shapeHash(seed,k+58)-.5)*.20);
    const l=r*(.78+shapeHash(seed,k+61)*.46),w=l*(.33+shapeHash(seed,k+77)*.21);
    const lean=(shapeHash(seed,k+5)-.5)*l*.46;
    const g=ctx.createLinearGradient(0,0,lean,-l);g.addColorStop(0,rgbCSS(pal[0]));g.addColorStop(.48,rgbCSS(pal[1]));g.addColorStop(1,rgbCSS(pal[2]));
    ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,0);
    ctx.bezierCurveTo(-w*.75,-l*.38,lean-w,-l*.88,lean,-l);
    ctx.bezierCurveTo(lean+w,-l*.93,w*.76,-l*.35,0,0);ctx.fill();
    ctx.lineWidth=Math.max(.35,l*.03);ctx.strokeStyle=rgbCSS(mix(pal[0],pal[2],.58));ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(lean*.1,-l*.52,lean,-l*.85);ctx.stroke();ctx.restore();
  }
  const g=ctx.createRadialGradient(0,-r*.04,r*.03,0,0,r*.23);g.addColorStop(0,"#ffdf8b");g.addColorStop(1,"#81521d");ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r*.22,0,tau);ctx.fill();ctx.restore();
}
function botanicalRaster(base:FireRaster,id:Botanical,slot:VariantSlot,size:number):FireRaster{
  const p=plants[id][slot-1],seed=slot*97+id.length*59,root=id==="plantRoots",woody=root||id==="plantBranches";
  const rendered=variantRaster(base,size,{
    warp:(x,y,u,v)=>{
      const bend=(Math.sin(v*6+p.angle*u*3)*.45+n(u*7+seed,v*7)*.85)*p.bend;
      const sway=(n(u*12,v*8+seed)*.65+Math.sin(u*8+v*4)*.19)*p.bend;
      return [x+size*bend,y+size*sway];
    },
    shade:q=>{
      const original=[q.r,q.g,q.b] as RGB,lum=clamp((q.r*.21+q.g*.72+q.b*.07)/225);
      const tint=clamp(lum+fb(q.u*12+seed,q.v*14)*.16+(-q.nx*.07-q.ny*.11)*(1-smooth(q.d/(size*.019))));
      const isPetal=id==="plantFlowers"&&q.r>q.g*1.16&&q.r>110||id==="plantFlowers"&&q.b>q.g*1.18;
      const palette=isPetal?flowerPalette[p.hue]:woody&&q.r>q.g*1.08?(slot%2?roots:paleRoots):p.palette;
      const target=tint<.5?mix(palette[0],palette[1],tint*2):mix(palette[1],palette[2],(tint-.5)*2);
      const rgb=mix(original,target,.79);return [rgb[0],rgb[1],rgb[2],q.a];
    },
  });
  const canvas=rendered.canvas,ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx)return rendered;
  const w=canvas.width,h=canvas.height,data=ctx.getImageData(0,0,w,h).data;
  const sample=(x:number,y:number)=>{const ix=Math.round(x),iy=Math.round(y);return ix>=1&&iy>=1&&ix<w-1&&iy<h-1?data[(iy*w+ix)*4+3]:0;};
  const step=Math.max(4,Math.round(size*p.stride));
  ctx.lineCap="round";ctx.lineJoin="round";
  // Only attach new organs to the existing glyph's tissue. Local normals
  // orient their growth; jitter positions, lengths and branching angles.
  // Existing counters and narrow strokes remain readable, because every
  // extension is bounded relative to font size.
  let count=0;
  for(let y=step; y<h-step; y+=step)for(let x=step;x<w-step;x+=step){
    const k=(Math.floor(x/step)+Math.floor(y/step)*131)+seed;
    const ox=x+(shapeHash(k,41)-.5)*step*.77,oy=y+(shapeHash(k,89)-.5)*step*.77;
    if(sample(ox,oy)<190)continue;
    if(++count>1800)break;
    const r=Math.max(1,size*.008*p.width),l=size*p.length*(.52+shapeHash(k,31)*.48);
    const rx=sample(ox-r*2,oy)-sample(ox+r*2,oy),ry=sample(ox,oy-r*2)-sample(ox,oy+r*2);
    let a=Math.hypot(rx,ry)>25?Math.atan2(ry,rx):(shapeHash(k,91)*tau);
    if(root)a=Math.PI*.5+(shapeHash(k,93)-.5)*1.9;
    if(id==="plantVines")a+=Math.sin(oy/size*9+seed)*p.angle;
    else a+=(shapeHash(k,18)-.5)*p.angle;
    const source={x:ox,y:oy},tip={x:ox+Math.cos(a)*l,y:oy+Math.sin(a)*l},bend=(shapeHash(k,73)-.5)*l*.7;
    const ctrl={x:(source.x+tip.x)/2-Math.sin(a)*bend,y:(source.y+tip.y)/2+Math.cos(a)*bend};
    growthCurve(ctx,source,ctrl,tip,r,p,woody);
    for(let j=0;j<p.forks;j++){
      const t=(j+1)/(p.forks+1),joint=at(source,ctrl,tip,t),fa=a+(j%2?1:-1)*(.32+p.angle*shapeHash(k,j+50));
      const ln=l*(1-t)*(.45+shapeHash(k,j+64)*.38),z={x:joint.x+Math.cos(fa)*ln,y:joint.y+Math.sin(fa)*ln};
      const b={x:(joint.x+z.x)/2+Math.cos(fa+.5)*ln*.12,y:(joint.y+z.y)/2+Math.sin(fa+.5)*ln*.12};
      growthCurve(ctx,joint,b,z,r*(1-t)*.58,p,woody);
      if(!root){
        const ll=size*p.leaf*(.68+shapeHash(k,j+76)*.64);
        lamina(ctx,z,fa+.65*(j%2?1:-1),ll,ll*(id==="plantMoss"?.18:.39),p,k+j);
      }
    }
    if(root)continue;
    if(id==="plantFlowers"&&shapeHash(k,99)>.42){
      blossom(ctx,tip,size*(.035+.018*shapeHash(k,73)),p,k);
    }else {
      const ll=size*p.leaf*(.65+shapeHash(k,28)*.79);
      lamina(ctx,tip,a,ll,ll*(id==="plantMoss"?.19:id==="plantHedge"?.59:.34),p,k+173);
    }
  }
  return rendered;
}

/** Add new variants without changing any of the six existing renderers.
 * All output is transparent outside the sculpted glyph/growth; no
 * external assets, repeated icon grids, background or simulated 3D claim. */
export function renderNatureVariant(base:FireRaster,id:string,slot:VariantSlot,size:number):FireRaster{
  if(Object.prototype.hasOwnProperty.call(soil,id))return mineralRaster(base,id as Mineral,slot,size);
  if(Object.prototype.hasOwnProperty.call(plants,id))return botanicalRaster(base,id as Botanical,slot,size);
  return base;
}
