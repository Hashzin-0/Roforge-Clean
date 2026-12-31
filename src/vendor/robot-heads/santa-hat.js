/* Atlas exported from the approved Blender model. No WebGL or per-frame mesh. */
const CELL=112, YAW=48, COLS=20, SCALE=2.2, CENTER=.6, PITCH=.18;
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const targets=new WeakMap(), atlases=new WeakMap();
let loading=null;
/** Decode once for all visible robots. The Christmas-only asset is never
 * requested outside the theme; a failed request can be retried. */
export function loadSantaHat(){
 if(!loading){
  loading=new Promise((resolve,reject)=>{
   const image=new Image();
   image.onload=()=>resolve(image);
   image.onerror=()=>reject(new Error("Santa hat atlas unavailable"));
   image.src="/branding/gui-santa-hat.webp";
  }).catch(error=>{loading=null;throw error;});
 }
 return loading;
}
export function santaHatMetrics(metrics,image) {
 if(!image)return metrics;
 const side=Math.ceil(metrics.unit*.60),top=Math.ceil(metrics.unit*.75),bottom=Math.ceil(metrics.unit*.1);
 return {...metrics,padSide:metrics.padSide+side,padTop:metrics.padTop+top,padBottom:metrics.padBottom+bottom,cx:metrics.cx+side,cy:metrics.cy+top};
}
/** Nearest dense view (7.5° yaw, ~10.3° pitch). A single silhouette
 * prevents crossfade ghosts when the pompom passes behind the crown/head. */
export function santaHatFrames(yaw,pitch) {
 const y=((yaw/TAU*YAW)%YAW+YAW)%YAW;
 return [[Math.round(y)%YAW,Math.round(clamp(pitch/PITCH+2,0,4)),1]];
}
// Cache native-size atlas cells, not downsampled images. Bound the cache per
// atlas so turning the head does not allocate or decode a new bitmap per RAF.
function tileFor(atlas,index){
 let tiles=atlases.get(atlas);
 if(!tiles){tiles=new Map();atlases.set(atlas,tiles);}
 let tile=tiles.get(index);
 if(tile){tiles.delete(index);tiles.set(index,tile);return tile;}
 tile=document.createElement("canvas");tile.width=tile.height=CELL;
 const ctx=tile.getContext("2d");if(!ctx)return null;
 ctx.drawImage(atlas,index%COLS*CELL,Math.floor(index/COLS)*CELL,CELL,CELL,0,0,CELL,CELL);
 tiles.set(index,tile);
 if(tiles.size>64)tiles.delete(tiles.keys().next().value);
 return tile;
}
function lightPosition(yaw,pitch){
 const y=yaw/YAW*TAU,p=(pitch-2)*PITCH,x=.775,vy=-.51,z=-.015;
 const sx=Math.cos(y)*x+Math.sin(y)*Math.sin(p)*vy+Math.sin(y)*Math.cos(p)*z;
 const sy=Math.cos(p)*vy-Math.sin(p)*z;
 return [CELL*(.5+sx/SCALE),CELL*(.5+(sy+CENTER)/SCALE),CELL*.105/SCALE];
}
function litTile(target,tile,index,yaw,pitch,tone,pulse){
 let entry=targets.get(target);
 if(!entry){
  const canvas=document.createElement("canvas");canvas.width=canvas.height=CELL;
  const ctx=canvas.getContext("2d");if(!ctx)return tile;
  entry={canvas,ctx,index:-1,rgb:"",pulse:-1,light:null};targets.set(target,entry);
 }
 const rgb=tone.map(Math.round).join(",");
 if(entry.index===index&&entry.rgb===rgb&&entry.pulse===pulse)return entry.canvas;
 const ctx=entry.ctx;
 if(entry.index!==index||entry.rgb!==rgb||!entry.light){
  const [px,py,r]=lightPosition(yaw,pitch);
  const light=ctx.createRadialGradient(px-r*.2,py-r*.2,r*.04,px,py,r*1.42);
  light.addColorStop(0,"rgba(255,255,246,.78)");
  light.addColorStop(.40,"rgba("+rgb+",.79)");
  light.addColorStop(.76,"rgba("+rgb+",.55)");
  light.addColorStop(1,"rgba("+rgb+",0)");
  entry.light=light;entry.index=index;entry.rgb=rgb;
 }
 const [px,py,r]=lightPosition(yaw,pitch);
 ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
 ctx.clearRect(0,0,CELL,CELL);ctx.drawImage(tile,0,0);
 // source-atop confines illumination to actual fibers, including occlusion.
 ctx.globalCompositeOperation="source-atop";ctx.globalAlpha=pulse;
 ctx.fillStyle=entry.light;ctx.fillRect(px-r*1.5,py-r*1.5,r*3,r*3);
 ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";entry.pulse=pulse;
 return entry.canvas;
}
export function drawSantaHat(t,atlas,project,unit,pose,tone,pulse) {
 const [yaw,pitch]=santaHatFrames(pose.yaw,pose.pitch)[0],index=pitch*YAW+yaw;
 const tile=tileFor(atlas,index);if(!tile)return;
 const source=pulse>0.01?litTile(t.canvas,tile,index,yaw,pitch,tone,clamp(pulse,0,1)):tile;
 const origin=project(0,0,0),roll=pose.roll,cr=Math.cos(roll),sr=Math.sin(roll);
 t.save();t.setTransform(cr*pose.sx,sr*pose.sy,-sr*pose.sx,cr*pose.sy,origin[0],origin[1]);
 t.drawImage(source,-SCALE*unit/2,(-SCALE/2-CENTER)*unit,SCALE*unit,SCALE*unit);
 t.restore();
}
