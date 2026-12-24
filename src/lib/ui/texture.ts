import { z } from "zod";

export const TEXTURE_KINDS = ["wood","paint","ground","grass","wallpaper","relief","water","paper","brick","tile","stone"] as const;
export type TextureKind = typeof TEXTURE_KINDS[number];
export const TEXTURE_LABELS: Record<TextureKind,string> = {
  wood:"Madeira",paint:"Tinta",ground:"Terra",grass:"Grama",wallpaper:"Papel de parede",
  relief:"Relevo",water:"Água",paper:"Papel",brick:"Tijolo",tile:"Ladrilhos",stone:"Pedra"
};
const colors: Record<TextureKind,string> = {
  wood:"#a46c3d",paint:"#b76d51",ground:"#795336",grass:"#568039",wallpaper:"#b79077",
  relief:"#a8a298",water:"#328eaa",paper:"#d8c5a1",brick:"#a85236",tile:"#648d91",stone:"#88847d"
};
export const TextureConfigSchema = z.object({
  kind:z.enum(TEXTURE_KINDS), source:z.enum(["procedural","image"]),
  color:z.string().regex(/^#[0-9a-fA-F]{6}$/), seed:z.number().int().min(0).max(2147483647),
  size:z.number().int().min(128).max(1024), scale:z.number().int().min(2).max(24),
  variation:z.number().min(0).max(1), relief:z.number().min(0).max(2),
  roughness:z.number().min(0).max(1), mirror:z.boolean()
}).strict();
export type TextureConfig = z.infer<typeof TextureConfigSchema>;
export const DEFAULT_TEXTURE:TextureConfig = {
  kind:"wood",source:"procedural",color:colors.wood,seed:42,size:512,scale:8,
  variation:.65,relief:.8,roughness:.7,mirror:true
};
export function texturePreset(kind:TextureKind):Partial<TextureConfig> {
  return {kind,color:colors[kind],source:"procedural",scale:kind==="wood"?6:8,
    roughness:kind==="water"?.15:kind==="tile"?.3:.75};
}
const fract=(n:number)=>n-Math.floor(n);
const mod=(n:number,m:number)=>((n%m)+m)%m;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(n:number)=>n*n*(3-2*n);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
function hash(x:number,y:number,seed:number) {
  let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(seed,1274126177);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967295;
}
/** Periodic value noise. Integer periods keep the texture seamless. */
export function textureNoise(x:number,y:number,periodX:number,periodY:number,seed:number) {
  const ix=Math.floor(x),iy=Math.floor(y),fx=smooth(fract(x)),fy=smooth(fract(y));
  const h=(a:number,b:number)=>hash(mod(a,periodX),mod(b,periodY),seed);
  return mix(mix(h(ix,iy),h(ix+1,iy),fx),mix(h(ix,iy+1),h(ix+1,iy+1),fx),fy);
}
function cells(u:number,v:number,n:number,seed:number) {
  const x=u*n,y=v*n,ix=Math.floor(x),iy=Math.floor(y);
  let first=Infinity,second=Infinity,id=0,facet=0;
  for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) {
    const cx=ix+i,cy=iy+j,hx=mod(cx,n),hy=mod(cy,n);
    const dx=cx+.15+.7*hash(hx,hy,seed)-x;
    const dy=cy+.15+.7*hash(hx,hy,seed+1)-y;
    const d=dx*dx+dy*dy;
    if(d<first){
      second=first;first=d;id=hash(hx,hy,seed+2);
      facet=clamp(.5+dx*(id-.5)*.8+dy*(hash(hx,hy,seed+4)-.5)*.8);
    }else if(d<second)second=d;
  }
  return {edge:Math.sqrt(second)-Math.sqrt(first),id,facet};
}
export function textureSample(config:TextureConfig,u:number,v:number):{height:number;tone:number} {
  const {kind,seed,scale:n}=config;
  u=fract(u);v=fract(v);
  const noise=(frequency:number,offset=0)=>textureNoise(u*frequency,v*frequency,frequency,frequency,seed+offset);
  const coarse=noise(n,0),medium=noise(n*4,7),fine=noise(n*16,13);
  const grain=(coarse*.5+medium*.3+fine*.2);
  let height=grain,tone=grain;
  switch(kind) {
    case "wood": {
      const warp=textureNoise(u*2,v*4,2,4,seed+3);
      const rings=.5+.5*Math.sin(2*Math.PI*(v*n*3+warp*2.5));
      const fibers=textureNoise(u*4,v*n*12,4,n*12,seed+8);
      height=rings*.35+fibers*.3+grain*.35;tone=rings*.45+fibers*.35+coarse*.2;break;
    }
    case "brick": case "tile": {
      const rows=n%2===0?n:n+1, row=Math.floor(v*rows);
      const cols=kind==="brick"?Math.max(2,Math.floor(rows/2)):rows;
      const x=u*cols+(kind==="brick"&&row%2? .5:0),y=v*rows;
      const edge=Math.min(fract(x),1-fract(x),fract(y),1-fract(y));
      const bevel=smooth(clamp((edge-.018)/.075));
      const block=hash(mod(Math.floor(x),cols),mod(row,rows),seed+21);
      height=bevel*(.65+.2*grain+.15*block);
      tone=bevel*(.45*block+.35*grain+.2)+.08*(1-bevel);break;
    }
    case "stone": case "relief": {
      const cell=cells(u,v,n,seed+30),ridge=smooth(clamp(cell.edge*(kind==="relief"?3:5)));
      if(kind==="relief") {
        height=ridge*(.3+.7*cell.facet);
        tone=height;
      } else {
        height=ridge*(.45+.35*cell.id)+.2*grain;
        tone=ridge*(.4*cell.id+.4*grain+.2)+.08*(1-ridge);
      }
      break;
    }
    case "ground": {
      const grit=noise(n*24,23),pebbles=smooth(clamp((medium-.62)*5));
      height=grain*.45+grit*.3+pebbles*.25;
      tone=grain*.45+grit*.3+pebbles*.25;break;
    }
    case "grass": {
      const blades=textureNoise(u*n*12,v*n*2,n*12,n*2,seed+9);
      height=blades*.65+grain*.35;tone=blades*.55+grain*.45;break;
    }
    case "water": {
      const wave=.5+.5*Math.sin(2*Math.PI*(u*n+v*n+coarse*1.7));
      height=wave*.6+grain*.4;tone=wave*.45+grain*.55;break;
    }
    case "wallpaper": {
      const x=fract(u*n),y=fract(v*n);
      const diamond=1-Math.abs(x-.5)*2-Math.abs(y-.5)*2;
      const petals=Math.cos(2*Math.PI*x)*Math.cos(2*Math.PI*y);
      const motif=smooth(clamp((Math.abs(diamond-.15)<.12?1:0)*.7+clamp((petals-.3)*2)*.3));
      height=motif*.65+grain*.35;tone=motif*.75+grain*.25;break;
    }
    case "paint": height=grain*.75+fine*.25;tone=.65+grain*.35;break;
    case "paper": {
      const fiber=textureNoise(u*n*8,v*n*2,n*8,n*2,seed+5);
      height=grain*.5+fiber*.5;tone=.35+height*.65;break;
    }
  }
  return {height:clamp(height),tone:clamp(tone)};
}
export type TextureMaps = {size:number;color:Uint8ClampedArray;height:Uint8ClampedArray;normal:Uint8ClampedArray;roughness:Uint8ClampedArray};
type TextureSource = {width:number;height:number;data:Uint8ClampedArray};
export function* textureSteps(config:TextureConfig, source?:TextureSource):Generator<void,TextureMaps> {
  const {size}=config,count=size*size;
  const color=new Uint8ClampedArray(count*4),height=new Uint8ClampedArray(count*4);
  const normal=new Uint8ClampedArray(count*4),roughness=new Uint8ClampedArray(count*4),heights=new Float32Array(count);
  const base=[1,3,5].map(i=>parseInt(config.color.slice(i,i+2),16));
  const validSource=source&&source.width>0&&source.height>0&&source.data.length>=source.width*source.height*4?source:undefined;
  const fold=(n:number)=>config.mirror?1-Math.abs(2*n-1):n;
  for(let y=0;y<size;y++) {
    if(y%16===0)yield;
    for(let x=0;x<size;x++) {
    const k=y*size+x,i=k*4;
    let h:number,tone:number,rgb:number[];
    if(config.source==="image"&&validSource) {
      const sx=Math.min(validSource.width-1,Math.floor(fold(x/size)*validSource.width));
      const sy=Math.min(validSource.height-1,Math.floor(fold(y/size)*validSource.height));
      const pos=(sy*validSource.width+sx)*4;
      rgb=Array.from(validSource.data.slice(pos,pos+3));
      h=(rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722)/255;tone=h;
    } else {
      const sample=textureSample(config,x/size,y/size);h=sample.height;tone=sample.tone;
      const brightness=1+(tone-.5)*config.variation*1.6;
      rgb=base.map(c=>c*brightness);
    }
    heights[k]=h;
    for(let c=0;c<3;c++){color[i+c]=rgb[c];height[i+c]=h*255;roughness[i+c]=clamp(config.roughness+(h-.5)*.25*config.variation)*255;}
    color[i+3]=height[i+3]=roughness[i+3]=255;
    }
  }
  const at=(x:number,y:number)=>heights[mod(y,size)*size+mod(x,size)];
  for(let y=0;y<size;y++) {
    if(y%32===0)yield;
    for(let x=0;x<size;x++) {
    const i=(y*size+x)*4;
    const nx=(at(x-1,y)-at(x+1,y))*config.relief*5,ny=(at(x,y-1)-at(x,y+1))*config.relief*5;
    const len=Math.sqrt(nx*nx+ny*ny+1);
    normal[i]=(nx/len*.5+.5)*255;normal[i+1]=(ny/len*.5+.5)*255;normal[i+2]=(1/len*.5+.5)*255;normal[i+3]=255;
    }
  }
  return {size,color,height,normal,roughness};
}
export function generateTexture(config:TextureConfig, source?:TextureSource):TextureMaps {
  const steps=textureSteps(config,source);
  let next=steps.next();
  while(!next.done)next=steps.next();
  return next.value;
}
