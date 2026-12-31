import type { FireRaster } from "./graphy-fire-renderer";
import { graphyParam, type GraphyVariantOptions } from "./graphy-variant-options";
import { clamp, smooth, shapeNoise, shapeHash, type VariantSlot } from "./graphy-variant-kernel";
import { glyphMask, insideDistance, pixelsOf, type GlyphMask } from "./graphy-shape";

type RGB = readonly [number, number, number];
type Mineral = "earth"|"wood"|"stone"|"sand";
type Botanical = "plantVines"|"plantBranches"|"plantFlowers"|"plantHedge"|"plantMoss"|"plantRoots";
type Point={x:number;y:number};
type Cell={u:number;v:number;x:number;y:number;distance:number;edge:number;tone:number};
type ShapeSample={depth:number;alpha:number;rough:number;tint:number;spec?:number};
const tau=2*Math.PI;
const n=(x:number,y:number)=>shapeNoise(x,y)-.5;
const f=(x:number,y:number)=>n(x,y)*.65+n(x*2.13+19,y*2.13-8)*.26+n(x*4.19-5,y*4.19+7)*.09;
const mix=(a:RGB,b:RGB,t:number):RGB=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const css=(c:RGB)=>`rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
const curve=(a:Point,b:Point,c:Point,t:number):Point=>({x:(1-t)**2*a.x+2*t*(1-t)*b.x+t*t*c.x,y:(1-t)**2*a.y+2*t*(1-t)*b.y+t*t*c.y});
const rgba=(a:number)=>clamp(a,0,1);
const frac=(x:number)=>x-Math.floor(x);
function cell(x:number,y:number,seed:number):Cell{
  const ix=Math.floor(x),iy=Math.floor(y);let d=1e6,d2=1e6,u=0,v=0,wx=0,wy=0;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const a=ix+i,b=iy+j,cx=a+.1+.8*shapeHash(a+seed,b),cy=b+.1+.8*shapeHash(a,b-seed);
    const dd=(cx-x)**2+(cy-y)**2;
    if(dd<d){d2=d;d=dd;u=a;v=b;wx=cx-x;wy=cy-y;}else if(dd<d2)d2=dd;
  }
  return {u,v,x:wx,y:wy,distance:Math.sqrt(d),edge:Math.sqrt(d2)-Math.sqrt(d),tone:shapeHash(u+seed,v+49)};
}
const mineralIds=new Set(["earth","wood","stone","sand"]);
const botanicalIds=new Set(["plantVines","plantBranches","plantFlowers","plantHedge","plantMoss","plantRoots"]);
const mineralPalette:Record<Mineral,readonly (readonly [RGB,RGB,RGB])[]>={
  earth:[
    [[30,20,15],[92,62,39],[165,117,69]],[[47,30,19],[131,84,49],[207,162,109]],
    [[74,41,25],[166,98,56],[225,167,108]],[[46,28,18],[154,103,59],[219,190,128]],
    [[76,39,28],[157,82,61],[228,154,112]],[[51,29,17],[111,72,46],[196,138,92]],
  ],
  wood:[
    [[61,29,10],[167,96,40],[239,184,102]],[[44,23,12],[144,80,38],[229,173,110]],
    [[62,34,16],[173,112,52],[245,198,132]],[[47,30,17],[139,96,59],[216,179,117]],
    [[34,21,13],[101,66,41],[178,134,90]],[[50,26,17],[151,76,38],[239,176,118]],
  ],
  stone:[
    [[34,42,46],[104,122,126],[194,204,196]],[[33,35,37],[106,111,119],[216,213,202]],
    [[23,29,34],[68,84,92],[146,167,170]],[[49,43,38],[149,130,108],[237,222,193]],
    [[56,47,37],[144,132,107],[222,213,185]],[[36,34,29],[114,104,87],[202,190,165]],
  ],
  sand:[
    [[83,50,21],[194,126,57],[255,219,148]],[[107,68,33],[206,160,86],[252,227,175]],
    [[65,48,36],[152,122,80],[219,193,140]],[[94,60,33],[191,143,84],[246,218,166]],
    [[124,106,76],[211,192,144],[255,246,212]],[[64,48,38],[154,113,68],[236,212,163]],
  ],
};
type Field=(u:number,v:number,sdf:number,seed:number,size:number)=>ShapeSample;
/** The material is constructed in a signed-distance field, not painted on
 * the original flat letters. Each shape grammar produces its own opacity
 * (including real fissures and gaps), displaced boundary and physical relief. */
const field:Record<Mineral,readonly Field[]>={
  earth:[
    // Wet soil: coalescing irregular mounds separated by damp channels.
    (u,v,d,s,size)=>{const z=cell(u*6+f(u*5,v*5),v*7,s),h=1-smooth(z.distance/.9);const rip=f(u*19,v*21);
      return {depth:Math.max(0,d*.3)+size*(h*.043+rip*.009),alpha:rgba(d+size*(h-.26)*.065+.5),rough:h*.25+rip*.2,tint:z.tone*.17,spec:h*.16};},
    // Large clods: each angular aggregate has an individual beveled edge.
    (u,v,d,s,size)=>{const z=cell(u*11+f(u*9,v*9)*1.2,v*12+f(u*9+9,v*5)*.8,s),cap=smooth(z.edge/.29),gap=rgba((z.edge-.034)*size*.6);
      return {depth:size*(cap*.052+z.tone*.017),alpha:rgba(d+size*(cap-.40)*.048+.5)*gap,rough:f(u*41,v*43)*.21,tint:z.tone*.23};},
    // Dry crust breaks into thin plates with a visible split network.
    (u,v,d,s,size)=>{const z=cell(u*8+f(u*10,v*10)*1.5,v*10+f(u*10+9,v*11)*1.3,s),a=z.edge-.045,plate=smooth(a/.11);
      return {depth:size*(plate*.023+z.tone*.037+f(u*22,v*22)*.006),alpha:rgba(d+size*(plate-.5)*.034+.5)*rgba(a*size*.46),rough:f(u*33,v*36)*.15,tint:z.tone*.22};},
    // Sediment: stepped shelves with exposed laminae and small separations.
    (u,v,d,s,size)=>{const layer=v*16+f(u*3,v*3)*.95,idx=Math.floor(layer),ph=frac(layer),lip=shapeHash(idx,s),a=Math.min(ph,1-ph);
      return {depth:size*(.022+ph*.045+lip*.023),alpha:rgba(d+(lip-.45)*size*.051+.5)*rgba((a-.027)*size*.40),rough:n(u*32,v*90)*.15,tint:lip*.27};},
    // Clay: smooth bulging mass with compressed sculpting ridges.
    (u,v,d,s,size)=>{const b=v*8+Math.sin(u*9)*.47+f(u*3,v*4),ridge=.5+.5*Math.cos(b*tau),bulge=1-Math.exp(-Math.max(d,0)/(size*.035));
      return {depth:size*(bulge*.08+ridge**8*.027),alpha:rgba(d+size*(ridge-.45)*.031+.5),rough:n(u*22,v*25)*.09,tint:ridge*.10,spec:.20};},
    // Rubble: triangular shards; narrower irregular joins on all faces.
    (u,v,d,s,size)=>{const z=cell((u+f(u*4,v*5)*.12)*13,v*11,s),cut=Math.abs(z.x*.36+z.y),face=cut<.17?1:.45,bevel=smooth(z.edge/.18);
      return {depth:size*(bevel*.028+z.tone*.027+face*.015),alpha:rgba(d+size*(bevel-.45)*.056+.5)*rgba((z.edge-.03)*size*.55),rough:n(u*57,v*53)*.14,tint:face*.19+z.tone*.11};},
  ],
  wood:[
    // Bent laminated strips: grain and joints follow a curved veneer.
    (u,v,d,s,size)=>{const q=u+Math.sin(v*7)*.035+f(u*3,v*4)*.06,row=q*22,gr=Math.sin(row*tau),seam=1-smooth(Math.min(frac(row),1-frac(row))/.075);
      return {depth:Math.max(0,d*.22)+size*(.007*gr-.009*seam),alpha:rgba(d+size*(gr*.012)+.5),rough:n(q*110,v*7)*.13,tint:gr*.13-seam*.15,spec:.07};},
    // Knot growth fields: ring phase is diverted around each branch origin.
    (u,v,d,s,size)=>{const z=cell(u*2.5,v*2.3,s),dir=z.x*1.08,rad=Math.hypot(dir,z.y*.55),knot=Math.exp(-rad*rad*12);
      const grain=(u+f(u*4,v*6)*.040)*tau*23,ring=(rad+.025*f(u*9,v*11))*tau*11;
      const blend=smooth((knot-.12)*1.65),val=Math.cos(grain)*(1-blend)+Math.cos(ring)*blend;
      return {depth:Math.max(0,d*.25)+size*(val*.008-knot*.012),alpha:rgba(d+size*(knot*.009+n(u*23,v*15)*.027)+.5),rough:n(u*100,v*9)*.12,tint:val*.20-Math.exp(-rad*rad*56)*.36,spec:.10};},
    // End grain: actual little joined cross-section rounds with bark rims.
    (u,v,d,s,size)=>{const z=cell(u*8,v*8,s),r=z.distance,crack=Math.abs(Math.sin(Math.atan2(z.y,z.x)*3+z.tone*7)),ring=Math.cos((r+f(u*45,v*45)*.014)*38);
      return {depth:size*((1-smooth(r/.78))*.039+z.tone*.01+ring*.004),alpha:rgba(d+size*(.45-r)*.045+.5)*rgba((z.edge-.016)*size*.65),rough:n(u*48,v*46)*.08,tint:ring*.17-(r>.45?.19:0)-(crack<.035&&r>.27?.15:0)};},
    // Tangential sawn planks: distinct timber sections with end joints.
    (u,v,d,s,size)=>{const v0=v*8,idx=Math.floor(v0),u0=u*3+shapeHash(idx,s),phase=frac(v0),joint=Math.min(frac(u0),1-frac(u0));
      const grain=Math.sin((u+f(u*3,v*5)*.07)*tau*31),margin=Math.min(phase,1-phase);
      return {depth:size*(smooth(margin/.15)*.027+grain*.0014),alpha:rgba(d+size*(shapeHash(idx,s)-.5)*.03+.5)*rgba((margin-.015)*size*.6)*rgba((joint-.015)*size*.7),rough:n(u*89,v*7)*.12,tint:grain*.09+shapeHash(Math.floor(u0),idx)*.23};},
    // Bark plates grow and split primarily along the stem.
    (u,v,d,s,size)=>{const z=cell(u*15+f(u*7,v*3)*.42,v*5+f(u*3,v*6)*.6,s),lip=smooth(z.edge/.22),rid=n(u*54,v*9);
      return {depth:size*(lip*.06+rid*.012+z.tone*.01),alpha:rgba(d+size*(lip-.45)*.071+.5)*rgba((z.edge-.013)*size*.66),rough:rid*.28,tint:z.tone*.18-lip*.07};},
    // Carved polished wood: smooth bullnose, growth lines bend over convex relief.
    (u,v,d,s,size)=>{const bulge=1-Math.exp(-Math.max(0,d)/(size*.053)),phase=(v+Math.sin(u*8)*.036+bulge*.028+f(u*4,v*3)*.08)*tau*16;
      const fibre=n(u*8,v*108+Math.sin(u*6)*7),late=(.5+.5*Math.cos(phase))**5;
      return {depth:size*(bulge*.105+Math.sin(phase)*.0016),alpha:rgba(d+size*f(u*5,v*5)*.027+.5),rough:fibre*.11,tint:Math.sin(phase)*.11-late*.15,spec:.40};},
  ],
  stone:[
    // Stratified slab stone: chipped horizontal terraces.
    (u,v,d,s,size)=>{const y=v*13+f(u*3,v*4)*1.2,a=Math.floor(y),z=frac(y),edge=Math.min(z,1-z),step=shapeHash(a,s);
      return {depth:size*(smooth(edge/.16)*.042+step*.025),alpha:rgba(d+size*(step-.45)*.067+.5)*rgba((edge-.028)*size*.52),rough:n(u*49,v*17)*.14,tint:step*.24};},
    // Granite grains: a material aggregate with sculpted microcavities.
    (u,v,d,s,size)=>{const z=cell(u*29,v*29,s),grain=shapeHash(Math.floor(u*size),Math.floor(v*size));const solid=smooth(z.edge/.13);
      return {depth:size*(solid*.009+z.tone*.014),alpha:rgba(d+(solid-.4)*size*.04+.5),rough:(grain-.5)*.35,tint:(z.tone>.9?.4:z.tone<.18?-.31:z.tone*.12),spec:z.tone>.83?.12:0};},
    // Basalt columns: tall jointed prisms meeting at angled faces.
    (u,v,d,s,size)=>{const z=cell(u*9,v*3.3,s),flat1=.6*z.x+.45*z.y,flat2=-z.x*.65+.38*z.y,h=Math.max(flat1,flat2);
      return {depth:size*(.023+h*.07+z.tone*.023),alpha:rgba(d+size*(z.tone-.49)*.056+.5)*rgba((z.edge-.035)*size*.58),rough:n(u*48,v*11)*.08,tint:flat1>flat2?.24:-.12};},
    // Conchoidal fracture: radiating shell facets with contrasting fracture planes.
    (u,v,d,s,size)=>{const z=cell(u*5,v*5,s),rad=z.distance,phi=Math.atan2(z.y,z.x),wave=Math.cos(rad*34+Math.sin(phi*2)*.65),line=Math.abs(Math.sin(phi*3.5+z.tone*7));
      return {depth:size*(smooth(z.edge/.13)*.043+wave*.007+z.tone*.014),alpha:rgba(d+size*(wave*.018+f(u*5,v*7)*.033)+.5)*rgba((z.edge-.035)*size*.6),rough:(line<.06?-.14:0)+n(u*31,v*29)*.09,tint:wave*.15+z.tone*.13};},
    // Weathered pebbles: rounded volume, contact cracks and isolated pores.
    (u,v,d,s,size)=>{const z=cell(u*9,v*10,s),cap=Math.sqrt(Math.max(0,1-(z.distance/.71)**2)),pit=n(u*43,v*45);
      return {depth:size*(cap*.078+pit*.008),alpha:rgba(d+size*(cap-.50)*.075+.5)*rgba((z.edge-.011)*size*.8),rough:pit*.24,tint:z.tone*.22};},
    // Chiselled blocks: angled triangular faces and a sharp damaged rim.
    (u,v,d,s,size)=>{const z=cell(u*7+f(u*6,v*7)*.4,v*8,s),t=Math.atan2(z.y,z.x),plane=Math.cos(Math.floor(t*3/tau+5)*tau/3),b=smooth(z.edge/.13);
      return {depth:size*(b*.038+plane*.019+z.tone*.017),alpha:rgba(d+size*(b-.45)*.081+.5)*rgba((z.edge-.029)*size*.6),rough:n(u*40,v*41)*.08,tint:plane*.19};},
  ],
  sand:[
    // Wind-built dunes with continuous asymmetric bedform relief.
    (u,v,d,s,size)=>{const phase=(v*.79+u*.26+f(u*3,v*3)*.33)*tau*4,h=(Math.sin(phase)+.36*Math.sin(phase*2+.7))*.5,cap=1-Math.exp(-Math.max(0,d)/(size*.034));
      return {depth:size*(cap*.045+h*.027),alpha:rgba(d+(h+.15*f(u*10,v*12))*size*.056+.5),rough:n(u*100,v*100)*.14,tint:h*.18};},
    // Smaller migrating ripples with crest interruptions.
    (u,v,d,s,size)=>{const phase=(u*.48+v*.85+f(u*3,v*3)*.22)*tau*13,amp=smooth(.49+f(u*5,v*5)*2),h=Math.sin(phase)*amp;
      return {depth:size*(h*.017+Math.max(0,d)/size*.13),alpha:rgba(d+h*size*.028+.5),rough:n(u*120,v*120)*.17,tint:h*.13};},
    // Compacted wet sand forms thick irregular cohesive blocks.
    (u,v,d,s,size)=>{const z=cell(u*7+f(u*5,v*5),v*6,s),bevel=smooth(z.edge/.17),h=bevel*(.04+z.tone*.02);
      return {depth:size*h,alpha:rgba(d+size*(bevel-.5)*.027+.5)*rgba((z.edge-.018)*size*.49),rough:n(u*100,v*89)*.13,tint:z.tone*.15,spec:.17};},
    // Coarse individual aggregates with inter-grain space.
    (u,v,d,s,size)=>{const z=cell(u*26,v*25,s),h=Math.sqrt(Math.max(0,1-(z.distance/.66)**2));
      return {depth:size*(h*.021+z.tone*.006),alpha:rgba(d+size*(h-.36)*.044+.5)*rgba((z.edge-.012)*size*.9),rough:n(u*85,v*85)*.11,tint:z.tone*.30};},
    // Fine angular quartz particles: faceted rims, small sparkling grains.
    (u,v,d,s,size)=>{const z=cell(u*42,v*42,s),fct=Math.max(z.x,-z.y*.83),edge=smooth(z.edge/.12);
      return {depth:size*(edge*.010+fct*.006),alpha:rgba(d+size*(edge-.42)*.024+.5),rough:n(u*131,v*137)*.22,tint:z.tone*.18,spec:z.tone>.88?.42:.04};},
    // Washed sediment: alternating smooth deposits and wet gullies.
    (u,v,d,s,size)=>{const ph=(v*9+Math.sin(u*6)*.55+f(u*4,v*3)*1.35),z=frac(ph),t=shapeHash(Math.floor(ph),s),ridge=smooth(Math.min(z,1-z)/.21);
      return {depth:size*(ridge*.024+t*.015),alpha:rgba(d+size*(ridge-.47)*.035+.5),rough:n(u*81,v*77)*.14,tint:t*.30-ridge*.09,spec:(1-ridge)*.23};},
  ],
};
function makeCanvas(g:GlyphMask):[HTMLCanvasElement,CanvasRenderingContext2D]{
  const c=document.createElement("canvas");c.width=g.width;c.height=g.height;
  const ctx=c.getContext("2d");if(!ctx)throw new Error("Canvas indisponível.");return [c,ctx];
}
function raster(g:GlyphMask,canvas:HTMLCanvasElement):FireRaster{
  return {canvas,left:g.left,baseline:g.baseline,fontAscent:g.fontAscent,fontDescent:g.fontDescent};
}
function renderSolid(g:GlyphMask,id:Mineral,slot:VariantSlot,size:number,options?:GraphyVariantOptions){
  const {width:w,height:h}=g,[canvas,ctx]=makeCanvas(g),mask=pixelsOf(g.canvas);
  const inv=new Uint8ClampedArray(mask.length);for(let i=3;i<mask.length;i+=4)inv[i]=255-mask[i];
  const interior=insideDistance(mask,w,h),exterior=insideDistance(inv,w,h);
  const heights=new Float32Array(w*h),opacity=new Float32Array(w*h),tint=new Float32Array(w*h),rough=new Float32Array(w*h),spec=new Float32Array(w*h);
  const shape=field[id][slot-1],seed=slot*39+id.length*23,pal=mineralPalette[id][slot-1],top=g.baseline-g.ascent;
  const grain=graphyParam(options,"grain"),fracture=graphyParam(options,"fracture"),relief=.32+graphyParam(options,"relief")*1.36,
    density=graphyParam(options,"density"),flow=graphyParam(options,"flow"),detail=graphyParam(options,"detail");
  // Each pixel receives height/coverage exactly once, then finite difference
  // normals drive shading and contact occlusion. No per-frame simulation.
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x,d=interior[i]-exterior[i];
    if(d < -size*.08)continue;
    const u=(x-g.left)/size,v=(y-top)/size;
    const p=shape(u+(flow-.5)*Math.sin(v*9)*.12,v+(flow-.5)*u*.08,d+(density-.5)*size*.023,seed,size);
    let gap=fracture<.5&&d>0?p.alpha+(1-p.alpha)*(.5-fracture)*1.7*rgba(d):Math.pow(p.alpha,1+Math.max(0,fracture-.5)*3);
    if(fracture>.5){
      const z=cell(u*9+f(u*7,v*7)*.7,v*11,seed+11),width=(fracture-.5)*.09;
      gap*=rgba((z.edge-width)*size*.44+.5);
    }
    heights[i]=p.depth*relief;opacity[i]=rgba(gap);rough[i]=p.rough*(.35+grain*1.3)+n(u*(75+grain*80),v*(75+grain*80))*(detail-.5)*.15;
    tint[i]=p.tint;spec[i]=(p.spec??0)*(.65+detail*.7);
  }
  const img=ctx.createImageData(w,h),out=img.data;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x,a=opacity[i];if(a<.004)continue;
    const own=heights[i],l=opacity[i-1]>.1?heights[i-1]:Math.max(0,own-1.5),r=opacity[i+1]>.1?heights[i+1]:Math.max(0,own-1.5);
    const t=opacity[i-w]>.1?heights[i-w]:Math.max(0,own-1.5),b=opacity[i+w]>.1?heights[i+w]:Math.max(0,own-1.5);
    const nx=(l-r)*.48,ny=(t-b)*.48,mag=Math.hypot(nx,ny,1);
    const diffuse=(nx*-.42+ny*-.64+.73)/mag,crest=clamp(diffuse*.68+.25),shadow=clamp((l+r+t+b-4*own)*.092);
    const shine=spec[i]*Math.pow(clamp(crest),6),lit=clamp(.25+crest*.48-shadow*.22+tint[i]*.56+rough[i]*.4+shine*.5);
    const col=lit<.5?mix(pal[0],pal[1],lit*2):mix(pal[1],pal[2],(lit-.5)*2);
    out[i*4]=col[0];out[i*4+1]=col[1];out[i*4+2]=col[2];out[i*4+3]=a*255;
  }
  ctx.putImageData(img,0,0);return raster(g,canvas);
}

/** Medial graph of the supplied glyph. Zhang–Suen thinning preserves its
 * counters and junctions, supplying true connected growth axes. */
function medial(g:GlyphMask):{paths:Point[][];distance:Float32Array}{
  const {width:w,height:h}=g,rgba=pixelsOf(g.canvas),distance=insideDistance(rgba,w,h),a=new Uint8Array(w*h);
  let left=w,right=0,top=h,bottom=0;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(rgba[i*4+3]>127){a[i]=1;left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}}
  for(let it=0;it<Math.min(96,Math.max(w,h));it++){
    let changed=0;
    for(let pass=0;pass<2;pass++){
      const remove:number[]=[];
      for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
        const i=y*w+x;if(!a[i])continue;
        const p0=a[i-w],p1=a[i-w+1],p2=a[i+1],p3=a[i+w+1],p4=a[i+w],p5=a[i+w-1],p6=a[i-1],p7=a[i-w-1];
        const c=p0+p1+p2+p3+p4+p5+p6+p7;if(c<2||c>6)continue;
        if((1-p0)*p1+(1-p1)*p2+(1-p2)*p3+(1-p3)*p4+(1-p4)*p5+(1-p5)*p6+(1-p6)*p7+(1-p7)*p0!==1)continue;
        if(pass===0?(p0*p2*p4||p2*p4*p6):(p0*p2*p6||p0*p4*p6))continue;
        remove.push(i);
      }
      for(const i of remove)a[i]=0;changed+=remove.length;
    }
    if(!changed)break;
  }
  const neighbours=(i:number)=>{const ns:number[]=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    if((!dx&&!dy)||!a[i+dy*w+dx]||(dx&&dy&&(a[i+dx]||a[i+dy*w])))continue;ns.push(i+dy*w+dx);
  }return ns;};
  const graph=new Map<number,number[]>();for(let i=0;i<a.length;i++)if(a[i])graph.set(i,neighbours(i));
  const paths:Point[][]=[],used=new Set<string>(),key=(i:number,j:number)=>[Math.min(i,j),Math.max(i,j)].join(":");
  const point=(i:number):Point=>({x:i%w,y:Math.floor(i/w)});
  const trace=(start:number,next:number)=>{
    const path=[point(start)];let prev=start,cur=next;used.add(key(prev,cur));
    for(let guard=0;guard<graph.size+1;guard++){
      path.push(point(cur));const ns=graph.get(cur)??[],options=ns.filter(z=>z!==prev&&!used.has(key(cur,z)));
      if(ns.length!==2||!options.length)break;const q=options[0];used.add(key(cur,q));prev=cur;cur=q;
    }paths.push(path);
  };
  for(const [i,ns] of graph){if(!ns.length)paths.push([point(i)]);else if(ns.length!==2)for(const j of ns)if(!used.has(key(i,j)))trace(i,j);}
  for(const [i,ns] of graph)for(const j of ns)if(!used.has(key(i,j)))trace(i,j);
  return {paths,distance};
}
type StemMode="single"|"braid"|"zigzag"|"spindle"|"lattice"|"canopy";
type Organ="lobed"|"heart"|"lance"|"compound"|"needles"|"round"|"tendril"|"fork"|"fineRoot"|
  "rosette"|"bell"|"daisy"|"orchid"|"spike"|"blossom"|"pillow"|"feather"|"lichen"|"hair"|"fern"|"shag";
type Growth={stem:StemMode;organ:Organ;colors:readonly [RGB,RGB,RGB];stride:number;extent:number;radius:number;flower?:readonly [RGB,RGB,RGB]};
const green:readonly [RGB,RGB,RGB]=[[23,47,24],[52,118,41],[164,212,96]];
const lime:readonly [RGB,RGB,RGB]=[[37,58,21],[91,146,43],[208,230,113]];
const pine:readonly [RGB,RGB,RGB]=[[13,45,38],[31,93,64],[114,172,113]];
const silver:readonly [RGB,RGB,RGB]=[[26,58,46],[103,143,112],[186,217,178]];
const amber:readonly [RGB,RGB,RGB]=[[51,35,19],[133,89,37],[217,172,78]];
const bark:readonly [RGB,RGB,RGB]=[[35,20,12],[104,66,34],[186,136,85]];
const dry:readonly [RGB,RGB,RGB]=[[57,38,23],[141,105,61],[225,190,140]];
const rose:readonly [RGB,RGB,RGB]=[[97,17,50],[204,45,87],[255,176,198]];
const lily:readonly [RGB,RGB,RGB]=[[91,36,122],[186,114,218],[250,222,255]];
const gold:readonly [RGB,RGB,RGB]=[[146,70,16],[245,177,44],[255,244,181]];
const white:readonly [RGB,RGB,RGB]=[[133,109,80],[235,226,197],[255,255,245]];
const growth:Record<Botanical,readonly Growth[]>={
 plantVines:[
   {stem:"single",organ:"lobed",colors:green,stride:.073,extent:.102,radius:.026},
   {stem:"braid",organ:"tendril",colors:lime,stride:.106,extent:.117,radius:.018},
   {stem:"zigzag",organ:"heart",colors:pine,stride:.092,extent:.145,radius:.018},
   {stem:"spindle",organ:"lance",colors:silver,stride:.068,extent:.123,radius:.025},
   {stem:"lattice",organ:"compound",colors:amber,stride:.087,extent:.091,radius:.023},
   {stem:"canopy",organ:"round",colors:green,stride:.058,extent:.085,radius:.027},
 ],
 plantBranches:[
   {stem:"single",organ:"fork",colors:bark,stride:.12,extent:.144,radius:.047},
   {stem:"spindle",organ:"compound",colors:lime,stride:.10,extent:.126,radius:.033},
   {stem:"braid",organ:"fork",colors:dry,stride:.136,extent:.13,radius:.044},
   {stem:"zigzag",organ:"needles",colors:pine,stride:.105,extent:.145,radius:.027},
   {stem:"lattice",organ:"lance",colors:amber,stride:.113,extent:.108,radius:.036},
   {stem:"canopy",organ:"lobed",colors:silver,stride:.09,extent:.102,radius:.035},
 ],
 plantFlowers:[
   {stem:"single",organ:"rosette",colors:green,flower:rose,stride:.128,extent:.104,radius:.020},
   {stem:"zigzag",organ:"bell",colors:silver,flower:lily,stride:.102,extent:.121,radius:.017},
   {stem:"spindle",organ:"daisy",colors:lime,flower:white,stride:.118,extent:.095,radius:.022},
   {stem:"braid",organ:"orchid",colors:pine,flower:lily,stride:.145,extent:.128,radius:.018},
   {stem:"lattice",organ:"spike",colors:green,flower:gold,stride:.097,extent:.12,radius:.022},
   {stem:"canopy",organ:"blossom",colors:amber,flower:rose,stride:.086,extent:.09,radius:.023},
 ],
 plantHedge:[
   {stem:"canopy",organ:"round",colors:green,stride:.055,extent:.073,radius:.031},
   {stem:"lattice",organ:"compound",colors:pine,stride:.065,extent:.094,radius:.021},
   {stem:"spindle",organ:"lance",colors:silver,stride:.058,extent:.083,radius:.028},
   {stem:"braid",organ:"heart",colors:lime,stride:.054,extent:.086,radius:.024},
   {stem:"zigzag",organ:"needles",colors:amber,stride:.063,extent:.091,radius:.025},
   {stem:"single",organ:"lobed",colors:green,stride:.052,extent:.112,radius:.027},
 ],
 plantMoss:[
   {stem:"canopy",organ:"pillow",colors:lime,stride:.037,extent:.046,radius:.018},
   {stem:"single",organ:"feather",colors:pine,stride:.048,extent:.074,radius:.017},
   {stem:"lattice",organ:"lichen",colors:silver,stride:.045,extent:.053,radius:.022},
   {stem:"spindle",organ:"hair",colors:green,stride:.031,extent:.074,radius:.020},
   {stem:"braid",organ:"fern",colors:amber,stride:.048,extent:.066,radius:.016},
   {stem:"zigzag",organ:"shag",colors:lime,stride:.037,extent:.092,radius:.018},
 ],
 plantRoots:[
   {stem:"single",organ:"fork",colors:bark,stride:.125,extent:.132,radius:.048},
   {stem:"braid",organ:"fineRoot",colors:dry,stride:.087,extent:.095,radius:.026},
   {stem:"spindle",organ:"fork",colors:amber,stride:.105,extent:.155,radius:.043},
   {stem:"lattice",organ:"fineRoot",colors:bark,stride:.075,extent:.083,radius:.027},
   {stem:"canopy",organ:"fork",colors:dry,stride:.103,extent:.117,radius:.034},
   {stem:"zigzag",organ:"fineRoot",colors:amber,stride:.083,extent:.146,radius:.022},
 ],
};
function stroke(ctx:CanvasRenderingContext2D,ps:Point[],width:number,color:RGB){
  if(!ps.length)return;ctx.lineWidth=Math.max(.5,width);ctx.strokeStyle=css(color);ctx.fillStyle=css(color);
  ctx.beginPath();ctx.moveTo(ps[0].x,ps[0].y);
  if(ps.length===1){ctx.arc(ps[0].x,ps[0].y,width/2,0,tau);ctx.fill();return;}
  for(let i=1;i<ps.length-1;i++)ctx.quadraticCurveTo(ps[i].x,ps[i].y,(ps[i].x+ps[i+1].x)/2,(ps[i].y+ps[i+1].y)/2);
  ctx.lineTo(ps[ps.length-1].x,ps[ps.length-1].y);ctx.stroke();
}
function branch(ctx:CanvasRenderingContext2D,a:Point,b:Point,c:Point,r:number,pal:readonly [RGB,RGB,RGB],relief:number){
  const dx=c.x-a.x,dy=c.y-a.y,l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
  const gr=ctx.createLinearGradient(b.x+nx*r,b.y+ny*r,b.x-nx*r,b.y-ny*r);
  gr.addColorStop(0,css(mix(pal[1],pal[2],relief*.8)));gr.addColorStop(.48,css(pal[1]));gr.addColorStop(1,css(pal[0]));
  ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(a.x+nx*r,a.y+ny*r);ctx.quadraticCurveTo(b.x+nx*r*.65,b.y+ny*r*.65,c.x,c.y);
  ctx.quadraticCurveTo(b.x-nx*r*.36,b.y-ny*r*.36,a.x-nx*r,a.y-ny*r);ctx.closePath();ctx.fill();
}
function organLeaf(ctx:CanvasRenderingContext2D,o:Point,angle:number,len:number,org:Organ,pal:readonly [RGB,RGB,RGB],seed:number,detail:number){
  const w=len*(org==="heart"?.58:org==="round"?.55:org==="lance"?.22:.37),bend=(shapeHash(seed,97)-.5)*w*.7;
  ctx.save();ctx.translate(o.x,o.y);ctx.rotate(angle);
  const grad=ctx.createLinearGradient(0,-w,0,w);grad.addColorStop(0,css(pal[2]));grad.addColorStop(.42,css(pal[1]));grad.addColorStop(1,css(pal[0]));
  ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(0,0);
  if(org==="lobed"){
    ctx.bezierCurveTo(len*.11,-w*.35,len*.18,-w,len*.29,-w*.41);
    ctx.bezierCurveTo(len*.41,-w*1.20,len*.48,-w*.62,len*.54,-w*.40);
    ctx.bezierCurveTo(len*.71,-w*.91,len*.84,-w*.42,len,bend);
    ctx.bezierCurveTo(len*.84,w*.58,len*.7,w*.9,len*.59,w*.43);
    ctx.bezierCurveTo(len*.52,w*.93,len*.37,w*.81,len*.32,w*.4);
    ctx.bezierCurveTo(len*.18,w,len*.08,w*.35,0,0);
  }else if(org==="heart"){
    ctx.bezierCurveTo(-len*.15,-w*.30,len*.12,-w*1.13,len*.40,-w*.82);
    ctx.bezierCurveTo(len*.69,-w*.56,len*.84,-w*.21,len,bend);
    ctx.bezierCurveTo(len*.73,w*.27,len*.54,w*.8,len*.23,w*.78);
    ctx.bezierCurveTo(-len*.04,w*.66,-len*.08,w*.22,0,0);
  }else if(org==="round"){
    ctx.bezierCurveTo(len*.04,-w,len*.91,-w,len,bend);
    ctx.bezierCurveTo(len*.91,w*.94,len*.12,w*.94,0,0);
  }else{
    ctx.bezierCurveTo(len*.20,-w,len*.74,-w*.63,len,bend);
    ctx.bezierCurveTo(len*.68,w*.66,len*.13,w*.83,0,0);
  }ctx.closePath();ctx.fill();
  if(len>4&&detail>.15){
    ctx.strokeStyle=css(mix(pal[1],pal[2],.57));ctx.lineWidth=Math.max(.34,len*.022);
    ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(len*.55,bend*.15,len*.95,bend*.9);
    const count=1+Math.round(detail*4);
    for(let j=1;j<count;j++){const k=j/(count+1);ctx.moveTo(len*k,bend*k);ctx.lineTo(len*(k+.18),-w*Math.sin(Math.PI*k)*.65);ctx.moveTo(len*k,bend*k);ctx.lineTo(len*(k+.16),w*Math.sin(Math.PI*k)*.55);}
    ctx.stroke();
  }ctx.restore();
}
function blossom(ctx:CanvasRenderingContext2D,o:Point,r:number,org:Organ,pal:readonly [RGB,RGB,RGB],seed:number,detail:number,angle:number){
  const petal=(a:number,l:number,w:number,curve:number)=>{
    ctx.save();ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,0);
    ctx.bezierCurveTo(-w*.7,-l*.38,curve-w,-l*.80,curve,-l);
    ctx.bezierCurveTo(curve+w,-l*.90,w*.7,-l*.31,0,0);
    const gr=ctx.createLinearGradient(0,0,curve,-l);gr.addColorStop(0,css(pal[0]));gr.addColorStop(.52,css(pal[1]));gr.addColorStop(1,css(pal[2]));ctx.fillStyle=gr;ctx.fill();
    if(detail>.55){ctx.strokeStyle=css(mix(pal[1],pal[2],.4));ctx.lineWidth=.45;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(0,-l*.57,curve,-l*.84);ctx.stroke();}ctx.restore();
  };
  ctx.save();ctx.translate(o.x,o.y);ctx.rotate(org==="bell"?angle+Math.PI*.5:shapeHash(seed,91)*tau);
  if(org==="rosette"){
    // Nested asymmetrically curved petals wrapping a center, not a star icon.
    for(let layer=3;layer>=1;layer--)for(let i=0;i<layer+3;i++){const a=i*tau/(layer+3)+layer*.43;petal(a,r*(.38+layer*.21),r*(.25+layer*.11),r*.22);}
  }else if(org==="bell"){
    // Profiled drooping bell with fused petals and a rolled mouth.
    const gr=ctx.createLinearGradient(-r,0,r,0);gr.addColorStop(0,css(pal[0]));gr.addColorStop(.52,css(pal[2]));gr.addColorStop(1,css(pal[1]));
    ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(0,-r*.72);ctx.bezierCurveTo(-r*.28,-r*.36,-r*.2,r*.2,-r*.65,r*.62);
    ctx.quadraticCurveTo(-r*.27,r*.95,0,r*.67);ctx.quadraticCurveTo(r*.25,r*.95,r*.65,r*.62);
    ctx.bezierCurveTo(r*.15,r*.18,r*.3,-r*.33,0,-r*.72);ctx.fill();
  }else if(org==="orchid"){
    for(let i=0;i<3;i++)petal(i*tau/3,r*.98,r*.33,(i-1)*r*.18);
    petal(tau*.1,r*.62,r*.50,-r*.12);petal(tau*.4,r*.67,r*.46,r*.22);
    petal(Math.PI,r*.71,r*.27,r*.14);
  }else{
    const num=org==="daisy"?12:5;
    for(let i=0;i<num;i++)petal(i*tau/num+(shapeHash(seed,i+7)-.5)*.17,r*(.78+shapeHash(seed,i+11)*.26),r*(org==="daisy"?.16:.37),(shapeHash(seed,i+39)-.5)*r*.21);
  }
  if(org!=="bell"){const gr=ctx.createRadialGradient(-r*.06,-r*.08,0,0,0,r*.25);gr.addColorStop(0,"#ffe58f");gr.addColorStop(1,"#895319");ctx.fillStyle=gr;ctx.beginPath();ctx.arc(0,0,r*(org==="daisy"?.27:.13),0,tau);ctx.fill();}
  ctx.restore();
}
function growBotany(g:GlyphMask,id:Botanical,slot:VariantSlot,size:number,options?:GraphyVariantOptions):FireRaster{
  const [canvas,ctx]=makeCanvas(g),{paths,distance}=medial(g),p=growth[id][slot-1],root=id==="plantRoots",woody=id==="plantBranches"||root;
  const relief=.3+graphyParam(options,"relief")*.9,detail=graphyParam(options,"detail"),flow=.3+graphyParam(options,"flow")*1.4;
  const density=.58+graphyParam(options,"density")*.85,spread=.6+graphyParam(options,"spread")*.8,branchCount=graphyParam(options,"branching");
  const stride=Math.max(3,Math.round(size*p.stride/density)),seed=slot*41+id.length*31;
  ctx.lineJoin="round";ctx.lineCap="round";
  let serial=0;
  for(const pts of paths){
    if(!pts.length)continue;
    const pick=pts[Math.floor(pts.length/2)],d=distance[Math.round(pick.y)*g.width+Math.round(pick.x)]||size*.014;
    const radius=Math.max(size*.008,Math.min(size*p.radius*(root?1.18:1),d*(id==="plantHedge"?.64:root?.78:.53)));
    const palette=woody?p.colors:[mix(p.colors[0],bark[0],.38),mix(p.colors[1],bark[1],.20),p.colors[2]] as const;
    // Connected distinct stem grammars: single ribbon, braided paired axes,
    // zig-zag climbing, swelling spindle, lattice links, or dense canopy.
    const renderAxis=(offset:number,phase:number,width:number)=>{
      const ps=pts.map((o,i)=>{
        const l=pts[Math.max(0,i-2)],r=pts[Math.min(pts.length-1,i+2)],a=Math.atan2(r.y-l.y,r.x-l.x)+Math.PI*.5;
        const f0=offset*Math.sin(i/Math.max(2,size*.045)+phase);
        const wobble=p.stem==="zigzag"?Math.asin(Math.sin(i/Math.max(2,size*.035)))*radius*.35*flow:0;
        return {x:o.x+Math.cos(a)*(f0+wobble),y:o.y+Math.sin(a)*(f0+wobble)};
      });stroke(ctx,ps,width,palette[0]);stroke(ctx,ps,width*.73,palette[1]);stroke(ctx,ps.map(o=>({x:o.x-width*.13,y:o.y-width*.13})),Math.max(.45,width*.15*relief),palette[2]);
      if(woody&&detail>.4&&ps.length>2){
        const count=Math.round(detail*3);for(let j=0;j<count;j++){
          const off=width*(.24-j*.17);stroke(ctx,ps.filter((_,i)=>i%2===0).map((pt,i)=>({x:pt.x+off+n(i*.2,j+seed)*width*.13,y:pt.y-off})),
            Math.max(.32,width*.045),mix(palette[0],palette[1],.38));
        }
      }
    };
    if(p.stem==="braid"){renderAxis(radius*.87,0,radius*1.25);renderAxis(radius*.87,Math.PI,radius*1.07);if(root)renderAxis(radius*1.16,Math.PI*.5,radius*.46);}
    else if(p.stem==="lattice"){renderAxis(radius*.73,.3,radius*1.12);renderAxis(radius*.73,Math.PI+.3,radius*1.1);}
    else if(p.stem==="spindle"){renderAxis(radius*.15,.2,radius*(root?3.0:2.3));}
    else if(p.stem==="canopy"){renderAxis(radius*.25,.4,radius*2.15);if(root){renderAxis(radius*1.2,.2,radius*.55);renderAxis(radius*1.2,Math.PI+.2,radius*.62);}}
    else renderAxis(radius*.15,0,radius*1.8);
    const anchorCount=Math.max(1,Math.ceil(pts.length/stride*(.75+branchCount*.5)));
    for(let j=0;j<anchorCount;j++){
      const i=Math.min(pts.length-1,Math.round((j+.45)*pts.length/anchorCount)),o=pts[i],left=pts[Math.max(0,i-3)],right=pts[Math.min(pts.length-1,i+3)],k=serial+++seed;
      const tangent=Math.atan2(right.y-left.y,right.x-left.x),side=j%2?1:-1;
      const len=size*p.extent*spread*(.64+shapeHash(k,13)*.41);
      const a=root?(slot===3?tangent+side*.65:slot===4?tangent+side*1.40:Math.PI*.5+(shapeHash(k,54)-.5)*(slot===6?2.35:1.48)):
        tangent+side*(p.stem==="zigzag"?1.11:p.stem==="lattice"?1.57:.77)+(shapeHash(k,72)-.5)*.55*flow;
      const tip={x:o.x+Math.cos(a)*len,y:o.y+Math.sin(a)*len};
      const bend=(shapeHash(k,91)-.5)*len*.8*flow,mid={x:(o.x+tip.x)/2-Math.sin(a)*bend,y:(o.y+tip.y)/2+Math.cos(a)*bend};
      const br=Math.max(.55,radius*(woody?.52:.33));branch(ctx,o,mid,tip,br,palette,relief);
      const leaf=(pt:Point,ang:number,ll:number,org:Organ=p.organ)=>organLeaf(ctx,pt,ang,ll,org,p.colors,k+Math.round(ang*20),detail);
      const fork=(origin:Point,dir:number,length:number,rr:number,level:number)=>{
        const end={x:origin.x+Math.cos(dir)*length,y:origin.y+Math.sin(dir)*length};
        const m={x:(origin.x+end.x)/2-Math.sin(dir)*length*.17*flow,y:(origin.y+end.y)/2+Math.cos(dir)*length*.17*flow};
        branch(ctx,origin,m,end,rr,palette,relief);
        if(level>0){const a0=curve(origin,m,end,.42),a1=curve(origin,m,end,.68);fork(a0,dir-.66,length*.48,rr*.45,level-1);fork(a1,dir+.61,length*.40,rr*.37,level-1);}
      };
      switch(p.organ){
        case "fork":case "fineRoot":{
          const levels=p.organ==="fineRoot"?2:1,branches=1+Math.round(branchCount*(p.organ==="fineRoot"?4:2));
          for(let z=0;z<branches;z++){const t=(z+1)/(branches+1),anchor=curve(o,mid,tip,t);fork(anchor,a+(z%2?1:-1)*(.45+shapeHash(k,z)*.76),len*(.78-t*.44),br*(1-t*.48)*.69,levels);}
          break;}
        case "tendril":{
          // Attached helical tendril plus changing leaves at internodes.
          ctx.strokeStyle=css(p.colors[2]);ctx.lineWidth=Math.max(.55,br*.58);ctx.beginPath();ctx.moveTo(tip.x,tip.y);
          const r=len*.28;for(let z=0;z<35;z++){const t=z/34*1.7*tau,rad=r*(1-z/37);ctx.lineTo(tip.x+Math.cos(t+a)*rad-Math.cos(a)*r,tip.y+Math.sin(t+a)*rad-Math.sin(a)*r);}ctx.stroke();
          leaf(curve(o,mid,tip,.4),a+side*.8,len*.63,"heart");break;}
        case "compound":case "feather":case "fern":{
          const nLeaf=3+Math.round(branchCount*4);
          for(let z=1;z<=nLeaf;z++){const t=z/(nLeaf+1),pt=curve(o,mid,tip,t),ll=len*(.56-t*.32);
            if(p.organ==="fern"){for(let q=0;q<3;q++){leaf(pt,a+(q%2?1:-1)*(1.1+q*.12),ll*(1-q*.14),"lance");}}
            else{leaf(pt,a+.95,ll,p.organ==="feather"?"lance":"round");leaf(pt,a-.95,ll*.91,p.organ==="feather"?"lance":"round");}}
          leaf(tip,a,len*.21,"lance");break;}
        case "needles":case "hair":case "shag":{
          const count=(p.organ==="needles"?5:7)+Math.round(branchCount*5);
          for(let z=0;z<count;z++){const t=z/count,pt=curve(o,mid,tip,t),dir=p.organ==="shag"?Math.PI*.5+(z%2?-.35:.35):a+(z%2?1:-1)*(p.organ==="hair"?1.17:.67);
            const length=len*(.29+shapeHash(k,z+5)*.47),end={x:pt.x+Math.cos(dir)*length,y:pt.y+Math.sin(dir)*length};
            branch(ctx,pt,{x:(pt.x+end.x)/2,y:(pt.y+end.y)/2-length*.18},end,p.organ==="needles"?br*.40:Math.max(.38,br*.23),p.colors,relief);}
          break;}
        case "pillow":case "lichen":{
          // Moss cushions / folded lichen plates form connected tiny lobes
          // with a volume hierarchy around the tip, not periodic icons.
          const count=(p.organ==="lichen"?6:10)+Math.round(branchCount*4);
          for(let z=0;z<count;z++){const ang=z*2.39996+shapeHash(k,z)*.4,ll=len*(.28+shapeHash(k,z+15)*.32);
            const off={x:tip.x+Math.cos(ang)*ll*.33,y:tip.y+Math.sin(ang)*ll*.33};
            if(p.organ==="lichen")leaf(off,ang,ll,"lobed");else leaf(off,ang,ll,"round");}
          break;}
        case "rosette":case "bell":case "daisy":case "orchid":case "spike":case "blossom":{
          leaf(curve(o,mid,tip,.35),a+side*1.1,len*.47,"lance");
          if(p.organ==="spike"){for(let z=1;z<=4;z++){const t=z/5,pt=curve(o,mid,tip,t);blossom(ctx,pt,Math.max(2,len*(.26-t*.12)),"bell",p.flower!,k+z,detail,a+side*.2);}}
          else if(p.organ==="blossom"){for(let z=0;z<3;z++){const ang=a+(z-1)*.9,end={x:tip.x+Math.cos(ang)*len*.24,y:tip.y+Math.sin(ang)*len*.24};branch(ctx,tip,tip,end,br*.41,palette,relief);blossom(ctx,end,len*.31,"blossom",p.flower!,k+z,detail,ang);}}
          else blossom(ctx,tip,len*(p.organ==="orchid"?.57:.48),p.organ,p.flower!,k,detail,a);
          break;}
        default:{
          const count=id==="plantHedge"?4+Math.round(branchCount*3):2+Math.round(branchCount*2);
          for(let z=1;z<=count;z++){const t=z/(count+1),pt=curve(o,mid,tip,t),dir=a+(z%2?1:-1)*(.74+shapeHash(k,z+47)*.65);
            leaf(pt,dir,len*(.48+shapeHash(k,z+9)*.28),p.organ);}
          leaf(tip,a,len*.48,p.organ);
        }
      }
    }
  }
  if(id==="plantHedge"||id==="plantMoss"){
    const isHedge=id==="plantHedge",w=g.width,h=g.height;
    const step=Math.max(2,Math.round(size*(isHedge?.045:.024)/density));
    // Coverage grows from the interior's medial direction. This secondary
    // network consists of attached twigs and organs which build true volume.
    for(let y=step;y<h-step;y+=step)for(let x=step;x<w-step;x+=step){
      const k=Math.floor(y/step)*193+Math.floor(x/step)+seed,ox=Math.round(x+(shapeHash(k,6)-.5)*step*.70),oy=Math.round(y+(shapeHash(k,7)-.5)*step*.70);
      const at=oy*w+ox,depth=distance[at];if(depth<1)continue;
      const gx=distance[at+1]-distance[at-1],gy=distance[at+w]-distance[at-w],mag=Math.hypot(gx,gy)||1;
      const a={x:ox+gx/mag*Math.min(depth,step),y:oy+gy/mag*Math.min(depth,step)},origin={x:ox,y:oy};
      const ang=shapeHash(k,90)*tau,len=step*(.8+shapeHash(k,16)*.8)*spread;
      const stemWidth=Math.max(.32,len*(isHedge?.1:.07));
      const tip={x:ox+Math.cos(ang)*len*.46,y:oy+Math.sin(ang)*len*.46};
      branch(ctx,a,origin,tip,stemWidth,p.colors,relief);
      if(isHedge){
        const org=p.organ==="compound"||p.organ==="needles"?"lance":p.organ;
        const count=p.organ==="needles"?6:p.organ==="compound"?5:3;
        for(let j=0;j<count;j++){
          const ra=ang+j*2.39996,pt={x:tip.x+Math.cos(ra)*len*.15,y:tip.y+Math.sin(ra)*len*.15};
          organLeaf(ctx,pt,ra,len*(.65+shapeHash(k,j+43)*.65)*(p.organ==="needles"?.78:1.03),org,p.colors,k+j,detail);
        }
      }else if(p.organ==="hair"||p.organ==="shag"){
        for(let j=0;j<4;j++){
          const ra=p.organ==="shag"?Math.PI*.5+(shapeHash(k,j)-.5)*1.0:ang+j*.68;
          const ll=len*(.80+shapeHash(k,j+2)*.75),end={x:tip.x+Math.cos(ra)*ll,y:tip.y+Math.sin(ra)*ll};
          branch(ctx,tip,{x:(tip.x+end.x)/2-Math.sin(ra)*ll*.17,y:(tip.y+end.y)/2+Math.cos(ra)*ll*.17},end,stemWidth,p.colors,relief);
        }
      }else if(p.organ==="feather"||p.organ==="fern"){
        for(let j=1;j<4;j++){
          const t=j/4,pt={x:ox+(tip.x-ox)*t,y:oy+(tip.y-oy)*t};
          organLeaf(ctx,pt,ang+.86,len*(1-t*.57),"lance",p.colors,k+j,detail);
          organLeaf(ctx,pt,ang-.86,len*(1-t*.57),"lance",p.colors,k+j+8,detail);
        }
      }else{
        const org=p.organ==="lichen"?"lobed":"round";
        for(let j=0;j<4;j++)organLeaf(ctx,tip,ang+j*1.59,len*(.45+shapeHash(k,j+47)*.62),org,p.colors,k+j,detail);
      }
    }
  }
  return raster(g,canvas);
}


/** Fresh glyph geometry, independent of the existing six variants. The
 * original raster is only the compatibility fallback for unknown IDs. */
export function renderNatureVariant(base:FireRaster,id:string,slot:VariantSlot,size:number,text?:string,font?:string,options?:GraphyVariantOptions):FireRaster{
  if(!text||!font)return base;
  if(mineralIds.has(id))return renderSolid(glyphMask(text,font,size,.23,.23,.27),id as Mineral,slot,size,options);
  if(botanicalIds.has(id))return growBotany(glyphMask(text,font,size,.38,.34,.40),id as Botanical,slot,size,options);
  return base;
}
