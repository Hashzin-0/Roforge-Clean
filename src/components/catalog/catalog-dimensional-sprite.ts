import type {ChipKind} from "./catalog-chip-motion";

/**
 * Blender V3, 34 ordered RGBA frames per variant. Only fully transparent
 * margins were trimmed; each frame keeps the same origin. A one-pixel
 * transparent gutter separates cells. The frame at either end is empty.
 */
export const dimensionalSprites = {
 tag:{url:"/effects/dimensional-cut/tag-v3.webp",width:448,height:128,atlasWidth:3150,atlasHeight:650,
  pitchX:450,pitchY:130,columns:7,rows:5,frames:34,tipSpan:.9259646109172276},
 seal:{url:"/effects/dimensional-cut/seal-v3.webp",width:416,height:144,atlasWidth:2926,atlasHeight:730,
  pitchX:418,pitchY:146,columns:7,rows:5,frames:34,tipSpan:.9071738353142371},
} as const;

const images=new Map<ChipKind,{image:HTMLImageElement;ready:boolean}>();

/** Shared across all visible queues. Never downloads while feedback is off. */
export function warmDimensionalCut(kind:ChipKind){
 if(typeof Image==="undefined"||images.has(kind))return;
 const image=new Image(),entry={image,ready:false};
 images.set(kind,entry);
 image.decoding="async";
 image.onload=()=>{
  // Wait for decode before using the atlas, so the first strike cannot flash
  // an empty rectangle. Some browsers do not implement decode().
  if(typeof image.decode==="function"){
   void image.decode().then(()=>{entry.ready=true;},()=>{entry.ready=image.naturalWidth>0;});
  }else entry.ready=image.naturalWidth>0;
 };
 image.onerror=()=>{if(images.get(kind)===entry)images.delete(kind);};
 image.src=dimensionalSprites[kind].url;
}

export function dimensionalCutReady(kind:ChipKind){return images.get(kind)?.ready===true;}

/** Integer source rect, including the gutter, converted to sheet-relative
 * transforms. Transform-only steps let the compositor advance the atlas
 * without repainting the rest of the card or its separate negative wave. */
export function dimensionalSpriteFrame(kind:ChipKind,index:number){
 const s=dimensionalSprites[kind];
 const frame=Math.max(0,Math.min(s.frames-1,Math.floor(index)));
 const x=1+(frame%s.columns)*s.pitchX,y=1+Math.floor(frame/s.columns)*s.pitchY;
 return {x,y,transform:`translate3d(${(-100*x/s.atlasWidth).toFixed(8)}%,${(-100*y/s.atlasHeight).toFixed(8)}%,0)`};
}

export function dimensionalSpriteKeyframes(kind:ChipKind):Keyframe[]{
 const s=dimensionalSprites[kind];
 return Array.from({length:s.frames},(_,index)=>({
  transform:dimensionalSpriteFrame(kind,index).transform,
  offset:index/(s.frames-1),
  easing:"steps(1, end)",
 }));
}
