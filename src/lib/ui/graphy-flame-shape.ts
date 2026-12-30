import { clamp, deformMask, type GlyphMask, shapeNoise } from "./graphy-shape";

/** Pull the upper strokes of the glyph itself into the flame. The map is
 * monotone in Y, so the counters and the lower strokes remain connected.
 * The inverse is solved per pixel rather than overlaying flame icons. */
export function sculptFlameGlyph(g:GlyphMask,size:number,strength=1) {
  const {width:w,baseline,ascent}=g,top=baseline-ascent,hinge=top+ascent*.48;
  const lifts=new Float32Array(w);
  for(let x=0;x<w;x++){
    const u=x/size;
    const broad=shapeNoise(u*2.65+3.7,1.37);
    const fine=shapeNoise(u*6.8+8,4.3);
    lifts[x]=size*strength*(.11+.91*Math.pow(broad,2.15)+.20*fine);
  }
  const canvas=deformMask(g.canvas,(x,y)=>{
    const u=x/size,v=(baseline-y)/size;
    const rise=clamp((hinge-y)/(ascent*.48+size*.85));
    const bend=size*(.043*Math.sin(v*6.8+u*2.7)+.021*Math.sin(v*11-u*4.1));
    const sx=x-bend*(.35+.65*rise);
    if(y>=hinge)return [sx,y+size*.012*Math.sin(u*7.1+v*3)];
    const lx=Math.max(0,Math.min(w-1,Math.round(sx))),lift=lifts[lx];
    let lo=y,hi=y+lift;
    for(let n=0;n<11;n++){
      const mid=(lo+hi)*.5,t=clamp((hinge-mid)/Math.max(1,hinge-top));
      const weight=t*t*(3-2*t);
      if(mid-lift*weight<y)lo=mid;else hi=mid;
    }
    return [sx,(lo+hi)*.5];
  });
  return canvas;
}
