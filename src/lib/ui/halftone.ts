import { z } from "zod";

export const HALFTONE_SHAPES = ["circle","square","diamond","triangle","line","cross","star","arrow","hexagon","glyph"] as const;
export const HALFTONE_SOURCES = ["radial","linear","diamond","text","image"] as const;
export const HalftoneConfigSchema=z.object({
  width:z.number().int().min(128).max(2048),height:z.number().int().min(128).max(2048),
  source:z.enum(HALFTONE_SOURCES),shape:z.enum(HALFTONE_SHAPES),
  layout:z.enum(["grid","staggered","hex"]),
  variation:z.enum(["size","opacity","both"]),
  spacing:z.number().min(4).max(120),rotation:z.number().min(-180).max(180),
  shapeRotation:z.number().min(-180).max(180),density:z.number().min(0.1).max(2),
  contrast:z.number().min(0.25).max(3),threshold:z.number().min(0).max(1),
  invert:z.boolean(),color:z.string().regex(/^#[0-9a-fA-F]{6}$/),
  background:z.string().regex(/^#[0-9a-fA-F]{6}$/),transparent:z.boolean(),sourceColor:z.boolean(),
  centerX:z.number().min(0).max(1),centerY:z.number().min(0).max(1),
  spread:z.number().min(.1).max(2),sourceAngle:z.number().min(-180).max(180),
  glyph:z.string().min(1).max(4),
  text:z.string().max(120),font:z.enum(["sans-serif","serif","monospace","cursive"])
}).strict();
export type HalftoneConfig=z.infer<typeof HalftoneConfigSchema>;
export type HalftoneShape=HalftoneConfig["shape"];
export const DEFAULT_HALFTONE:HalftoneConfig={
  width:1024,height:1024,source:"radial",shape:"circle",layout:"staggered",variation:"size",
  spacing:32,rotation:0,shapeRotation:0,density:1,contrast:1,threshold:0,invert:false,
  centerX:.5,centerY:.5,spread:1,sourceAngle:0,glyph:"✦",color:"#ffffff",background:"#101010",transparent:false,sourceColor:false,text:"HALFTONE",font:"sans-serif"
};
export const HALFTONE_PATHS:Record<HalftoneShape,string>={
  circle:"M 0 -1 A 1 1 0 1 1 0 1 A 1 1 0 1 1 0 -1 Z",
  square:"M -1 -1 H 1 V 1 H -1 Z",
  diamond:"M 0 -1.35 L 1.35 0 0 1.35 -1.35 0 Z",
  triangle:"M 0 -1.25 L 1.15 1 -1.15 1 Z",
  line:"M -1 -.24 H 1 V .24 H -1 Z",
  cross:"M -.32 -1 H .32 V -.32 H 1 V .32 H .32 V 1 H -.32 V .32 H -1 V -.32 H -.32 Z",
  star:"M 0 -1.2 L .32 -.38 1.15 -.38 .48 .15 .72 1 0 .5 -.72 1 -.48 .15 -1.15 -.38 -.32 -.38 Z",
  arrow:"M -1 -.4 L .05 -.4 .05 -1 1.2 0 .05 1 .05 .4 -1 .4 Z",
  hexagon:"M -1 0 L -.5 -.87 .5 -.87 1 0 .5 .87 -.5 .87 Z",
  glyph:"M 0 0"
};
export type HalftoneMark={x:number;y:number;radius:number;opacity:number;angle:number;color:string};
export type PixelSource={width:number;height:number;data:Uint8ClampedArray};
const clamp=(v:number)=>Math.max(0,Math.min(1,v));

export function sourceStrength(source:HalftoneConfig["source"],x:number,y:number,
  centerX=.5,centerY=.5,spread=1,sourceAngle=0):number {
  const dx=x-centerX,dy=y-centerY;
  if(source==="radial")return clamp(1-Math.hypot(dx*2,dy*2)/spread);
  if(source==="diamond")return clamp(1-(Math.abs(dx)*2+Math.abs(dy)*2)/spread);
  if(source==="linear"){
    const a=sourceAngle*Math.PI/180;
    return clamp(.5+(dx*Math.sin(a)+dy*Math.cos(a))/spread);
  }
  return 0;
}

/** Shared mark geometry for raster and vector output. Limits protect interactive previews. */
export function generateHalftone(config:HalftoneConfig,source?:PixelSource):HalftoneMark[] {
  const {width:w,height:h}=config;
  const angle=config.rotation*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle);
  const step=Math.max(config.spacing,Math.sqrt(w*h/45000));
  const diagonal=Math.hypot(w,h);
  const rowStep=config.layout==="hex"?step*Math.sqrt(3)/2:step;
  const marks:HalftoneMark[]=[];
  const validSource=source && source.width>0 && source.height>0 && source.data.length>=source.width*source.height*4;
  const rows=Math.ceil(diagonal/rowStep/2)+1,cols=Math.ceil(diagonal/step/2)+1;
  for(let row=-rows;row<=rows;row++) for(let col=-cols;col<=cols;col++){
    const gx=(col+(config.layout!=="grid" && Math.abs(row)%2 ? .5:0))*step;
    const gy=row*rowStep;
    const x=w/2+gx*cos-gy*sin,y=h/2+gx*sin+gy*cos;
    if(x<0||y<0||x>=w||y>=h)continue;
    let strength=sourceStrength(config.source,x/w,y/h,config.centerX,config.centerY,config.spread,config.sourceAngle),color=config.color;
    if(validSource && (config.source==="image"||config.source==="text")){
      const px=Math.min(source.width-1,Math.floor(x/w*source.width));
      const py=Math.min(source.height-1,Math.floor(y/h*source.height));
      const i=(py*source.width+px)*4,d=source.data;
      strength=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255*(d[i+3]/255);
      if(config.sourceColor && config.source==="image")color="#"+[d[i],d[i+1],d[i+2]].map(n=>n.toString(16).padStart(2,"0")).join("");
    }
    if(config.invert)strength=1-strength;
    strength=clamp((strength-.5)*config.contrast+.5);
    if(strength<=config.threshold)continue;
    const amount=clamp((strength-config.threshold)/(1-config.threshold||1)*config.density);
    if(amount<=0)continue;
    const radius=step*.46*(config.variation==="opacity"?1:Math.sqrt(amount));
    marks.push({x,y,radius,opacity:config.variation==="size"?1:amount,angle:config.shapeRotation,color});
  }
  return marks;
}
export function halftoneSvg(config:HalftoneConfig,marks:HalftoneMark[]):string {
  const bg=config.transparent?"":`<rect width="${config.width}" height="${config.height}" fill="${config.background}"/>`;
  const glyph=config.glyph.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  const paths=marks.map(m=>{
    const transform=`translate(${m.x.toFixed(2)} ${m.y.toFixed(2)}) rotate(${m.angle}) scale(${m.radius.toFixed(2)})`;
    if(config.shape==="glyph")return `<text x="0" y="0" text-anchor="middle" dominant-baseline="central" font-family="${config.font}" font-size="2" fill="${m.color}" opacity="${m.opacity.toFixed(3)}" transform="${transform}">${glyph}</text>`;
    return `<path d="${HALFTONE_PATHS[config.shape]}" fill="${m.color}" opacity="${m.opacity.toFixed(3)}" transform="${transform}"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${config.width}" height="${config.height}" viewBox="0 0 ${config.width} ${config.height}">${bg}${paths}</svg>`;
}
export function drawHalftone(ctx:CanvasRenderingContext2D,config:HalftoneConfig,marks:HalftoneMark[]) {
  ctx.clearRect(0,0,config.width,config.height);
  if(!config.transparent){ctx.fillStyle=config.background;ctx.fillRect(0,0,config.width,config.height);}
  const path=new Path2D(HALFTONE_PATHS[config.shape]);
  for(const mark of marks){
    ctx.save();ctx.translate(mark.x,mark.y);ctx.rotate(mark.angle*Math.PI/180);
    ctx.scale(mark.radius,mark.radius);ctx.globalAlpha=mark.opacity;ctx.fillStyle=mark.color;
    if(config.shape==="glyph"){
      ctx.font="2px "+config.font;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(config.glyph,0,0);
    } else ctx.fill(path);
    ctx.restore();
  }
}

/** Single-page PDF containing the rendered image, sized at 96 CSS pixels per inch. */
export function halftonePdf(jpeg:Uint8Array,width:number,height:number):Blob {
  const encoder=new TextEncoder(),chunks:BlobPart[]=[];
  let position=0;
  const offsets=[0];
  const append=(value:string|Uint8Array)=>{
    const bytes=typeof value==="string"?encoder.encode(value):new Uint8Array(value);
    chunks.push(bytes);position+=bytes.length;
  };
  const object=(id:number,body:string)=>{offsets[id]=position;append(id+" 0 obj\n"+body+"\nendobj\n");};
  const w=width*.75,h=height*.75;
  append("%PDF-1.4\n");
  object(1,"<< /Type /Catalog /Pages 2 0 R >>");
  object(2,"<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object(3,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  offsets[4]=position;
  append(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
  append(jpeg);append("\nendstream\nendobj\n");
  const drawing=`q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q\n`;
  object(5,`<< /Length ${encoder.encode(drawing).length} >>\nstream\n${drawing}endstream`);
  const xref=position;
  append("xref\n0 6\n0000000000 65535 f \n");
  for(let i=1;i<=5;i++)append(String(offsets[i]).padStart(10,"0")+" 00000 n \n");
  append(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks,{type:"application/pdf"});
}
