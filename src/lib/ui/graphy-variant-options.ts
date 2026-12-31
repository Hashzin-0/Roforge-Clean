import { z } from "zod";
import type { GraphyFamily } from "./graphy-variant-registry";
import type { GraphyStudySlot } from "./graphy-text-types";
import type { FireRaster } from "./graphy-fire-renderer";

/** Per-variant parameters are persisted with the text, never globally. */
export const GRAPHY_TYPE_STYLES = ["auto","original","rounded","serif","mono","display","script","slab"] as const;
export const GRAPHY_PARAM_KEYS = ["height","flow","branching","heat","glow","volume","tension","clarity","thickness","iridescence","density","turbulence","roughness","relief","transmission","fracture","detail","reflection","spread","grain","saturation"] as const;
export type GraphyParam = typeof GRAPHY_PARAM_KEYS[number];
export type GraphyTypeStyle = typeof GRAPHY_TYPE_STYLES[number];
const percent=z.number().min(0).max(100);
const angle=z.number().min(0).max(360);
const hex=z.string().regex(/^#[0-9a-fA-F]{6}$/);
const slot=z.union([z.literal(1),z.literal(2),z.literal(3),z.literal(4),z.literal(5),z.literal(6),z.literal(7),z.literal(8),z.literal(9),z.literal(10),z.literal(11),z.literal(12)]);
export const GraphySceneOptionsSchema=z.object({
  depth:percent.optional(),bevel:percent.optional(),yaw:z.number().min(-180).max(180).optional(),
  pitch:z.number().min(-85).max(85).optional(),light:percent.optional(),lightAngle:angle.optional(),roughness:percent.optional(),
}).strict();
export type GraphySceneOptions=z.infer<typeof GraphySceneOptionsSchema>;
export const GraphyVariantOptionsSchema=z.object({
  typeStyle:z.enum(GRAPHY_TYPE_STYLES).optional(),
  width:percent.optional(),slant:percent.optional(),weight:percent.optional(),
  form:slot.optional(),direction:angle.optional(),wind:percent.optional(),distortion:percent.optional(),
  tint:hex.optional(),tintAmount:percent.optional(),
  gradient:z.object({start:hex,end:hex,angle,amount:percent,
    mode:z.enum(["linear","radial","conic"]).optional(),
    centerX:percent.optional(),centerY:percent.optional(),
    stops:z.array(z.object({color:hex,at:percent}).strict()).max(6).optional(),
  }).strict().optional(),
  renderMode:z.enum(["2d","3d"]).optional(),scene:GraphySceneOptionsSchema.optional(),
  params:z.record(z.enum(GRAPHY_PARAM_KEYS),percent).optional(),
}).strict();
export type GraphyVariantOptions = z.infer<typeof GraphyVariantOptionsSchema>;
export const GRAPHY_FAMILY_CONTROLS:Record<GraphyFamily,readonly GraphyParam[]> = {
  mud:["flow","grain","density","relief","fracture","detail"],
  ice:["fracture","transmission","reflection","relief","clarity","detail"],
  cosmic:["density","flow","turbulence","relief","glow","iridescence"],
  fire:["height","flow","branching","heat","glow","turbulence"],
  wax:["flow","thickness","roughness","transmission","relief","detail"],
  water:["flow","volume","tension","clarity","spread","detail"],
  bubble:["thickness","iridescence","tension","clarity","volume","detail"],
  smoke:["density","flow","turbulence","spread","detail","volume"],
  metal:["roughness","relief","reflection","grain","fracture","detail"],
  gem:["fracture","transmission","reflection","relief","clarity","detail"],
  nature:["grain","fracture","relief","density","flow","detail"],
  botany:["branching","density","spread","relief","flow","detail"],
  optics:["reflection","glow","iridescence","spread","saturation","detail"],
};
export const GRAPHY_PARAM_LABELS:Record<GraphyParam,string>={
  height:"Altura",flow:"Fluxo",branching:"Ramificação",heat:"Calor",glow:"Brilho",
  volume:"Volume",tension:"Tensão",clarity:"Transparência",thickness:"Espessura",
  iridescence:"Iridescência",density:"Densidade",turbulence:"Turbulência",
  roughness:"Rugosidade",relief:"Relevo",transmission:"Transmissão de luz",
  fracture:"Fraturas",detail:"Detalhe",reflection:"Reflexos",spread:"Expansão",
  grain:"Granulação",saturation:"Saturação",
};
export function graphyParam(options:GraphyVariantOptions|undefined,key:GraphyParam):number {
  return (options?.params?.[key]??50)/100;
}
export function graphyVariantFont(font:string,size:number,slot:GraphyStudySlot,options?:GraphyVariantOptions):string {
  const automatic:Exclude<GraphyTypeStyle,"auto"|"original">[]=["rounded","serif","mono","display","script","slab"];
  const chosen=options?.typeStyle;
  const style=chosen&&chosen!=="auto"?chosen:automatic[slot-1];
  if(style==="original")return options?.weight===undefined?font:font.replace(/(?:[1-9]00|normal|bold)(?=\s+\d+(?:\.\d+)?px)/,String(Math.round((100+options.weight*8)/100)*100));
  const families:Record<Exclude<GraphyTypeStyle,"auto"|"original">,string>={
    rounded:'"Arial Rounded MT Bold", "Trebuchet MS", sans-serif',
    serif:'Georgia, "Times New Roman", serif',
    mono:'ui-monospace, "Courier New", monospace',
    display:'Impact, "Arial Black", sans-serif',
    script:'cursive',
    slab:'"Rockwell", "Courier New", serif',
  };
  const weight=options?.weight===undefined?(style==="serif"||style==="script"?600:800):
    Math.round((100+options.weight*8)/100)*100;
  return `${style==="serif"||style==="script"?"italic":"normal"} ${weight} ${size}px ${families[style]}`;
}
/** Post-render transforms affect the actual transparent pixels, including PNG
 * export. Geometry and color are changed independently of the selected recipe. */
export function applyGraphyVariantOptions(raster:FireRaster,options?:GraphyVariantOptions):FireRaster {
  if(!options)return raster;
  const width=options.width??50,slant=options.slant??50,amount=(options.tintAmount??65)/100;
  const gradient=options.gradient,wind=(options.wind??0)/100,distort=(options.distortion??0)/100;
  let result=raster;
  if((options.tint&&amount>0)||(gradient&&gradient.amount>0)){
    const rgb=options.tint?[1,3,5].map(i=>parseInt(options.tint!.slice(i,i+2),16)):undefined;
    const color=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
    const stops=gradient?[{at:0,rgb:color(gradient.start)},
      ...(gradient.stops??[]).map(s=>({at:s.at/100,rgb:color(s.color)})).sort((a,b)=>a.at-b.at),
      {at:1,rgb:color(gradient.end)}]:undefined;
    const angle=(gradient?.angle??0)*Math.PI/180,dx=Math.cos(angle),dy=Math.sin(angle);
    const c=document.createElement("canvas");c.width=raster.canvas.width;c.height=raster.canvas.height;
    const ctx=c.getContext("2d");if(!ctx)return raster;
    ctx.drawImage(raster.canvas,0,0);const im=ctx.getImageData(0,0,c.width,c.height),d=im.data;
    const lo=Math.min(0,dx*c.width)+Math.min(0,dy*c.height);
    const span=Math.abs(dx*c.width)+Math.abs(dy*c.height)||1;
    const cx=(gradient?.centerX??50)*c.width/100,cy=(gradient?.centerY??50)*c.height/100;
    const radius=Math.max(Math.hypot(cx,cy),Math.hypot(c.width-cx,cy),Math.hypot(cx,c.height-cy),Math.hypot(c.width-cx,c.height-cy),1);
    for(let i=0;i<d.length;i+=4)if(d[i+3]){
      const light=(d[i]*.2126+d[i+1]*.7152+d[i+2]*.0722)/255;
      const p=i/4,x=p%c.width,y=Math.floor(p/c.width);
      let t=Math.max(0,Math.min(1,(dx*x+dy*y-lo)/span));
      if(gradient?.mode==="radial")t=Math.min(1,Math.hypot(x-cx,y-cy)/radius);
      if(gradient?.mode==="conic")t=(((Math.atan2(y-cy,x-cx)-angle)/(Math.PI*2))%1+1)%1;
      let lower=0;
      if(stops)while(lower<stops.length-2&&t>stops[lower+1].at)lower++;
      const a=stops?.[lower],b=stops?.[lower+1],part=a&&b?Math.max(0,Math.min(1,(t-a.at)/Math.max(.00001,b.at-a.at))):0;
      for(let k=0;k<3;k++){
        let v=d[i+k];
        if(rgb){const target=rgb[k]*(.25+.95*light)+(255-rgb[k])*Math.max(0,light-.68)*.62;v=v*(1-amount)+target*amount;}
        if(gradient&&a&&b){const hue=a.rgb[k]*(1-part)+b.rgb[k]*part;
          const target=hue*(.27+1.05*light)+(255-hue)*Math.max(0,light-.72)*.7;
          v=v*(1-gradient.amount/100)+target*gradient.amount/100;}
        d[i+k]=v;
      }
    }
    ctx.putImageData(im,0,0);result={...raster,canvas:c};
  }
  if(wind||distort){
    const src=result.canvas,w=src.width,h=src.height,pad=Math.ceil(Math.max(w,h)*(.025+wind*.10+distort*.045));
    const c=document.createElement("canvas");c.width=w+pad*2;c.height=h+pad*2;
    const ctx=c.getContext("2d",{willReadFrequently:true}),sc=src.getContext("2d",{willReadFrequently:true});
    if(!ctx||!sc)return result;
    const input=sc.getImageData(0,0,w,h).data,im=ctx.createImageData(c.width,c.height),out=im.data;
    const a=(options.direction??0)*Math.PI/180,ux=Math.cos(a),uy=Math.sin(a),scale=Math.max(12,h*.23);
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
      const px=x-pad,py=y-pad,up=Math.max(0,Math.min(1,(result.baseline-py)/Math.max(1,h)));
      const bend=wind*h*.22*up*up;
      const warp=distort*h*.06;
      const sx=px-ux*bend-warp*Math.sin(py/scale*2.6+px/scale*.6);
      const sy=py-uy*bend-warp*Math.sin(px/scale*1.4+py/scale*.8);
      const ix=Math.floor(sx),iy=Math.floor(sy);if(ix<0||iy<0||ix>=w-1||iy>=h-1)continue;
      const fx=sx-ix,fy=sy-iy,at=(iy*w+ix)*4,ids=[at,at+4,at+w*4,at+w*4+4],ws=[(1-fx)*(1-fy),fx*(1-fy),(1-fx)*fy,fx*fy];
      let alpha=0,r=0,g=0,b=0;
      for(let j=0;j<4;j++){const i=ids[j],v=input[i+3]*ws[j];alpha+=v;r+=input[i]*v;g+=input[i+1]*v;b+=input[i+2]*v;}
      if(alpha<.5)continue;const i=(y*c.width+x)*4;
      out[i]=r/alpha;out[i+1]=g/alpha;out[i+2]=b/alpha;out[i+3]=alpha;
    }
    ctx.putImageData(im,0,0);result={...result,canvas:c,left:result.left+pad,baseline:result.baseline+pad};
  }
  if(width!==50||slant!==50){
    const sx=.65+width*.007,skew=(slant-50)*.006;
    const src=result.canvas,pad=Math.ceil(Math.abs(skew)*src.height),c=document.createElement("canvas");
    c.width=Math.ceil(src.width*sx+pad*2);c.height=src.height;
    const ctx=c.getContext("2d");if(!ctx)return result;
    ctx.setTransform(sx,0,skew,1,pad,0);ctx.drawImage(src,0,0);
    result={...result,canvas:c,left:result.left*sx+pad+skew*result.baseline};
  }
  return result;
}
