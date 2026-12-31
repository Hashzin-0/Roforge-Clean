/* Atlas exported from the approved Blender model. No WebGL or per-frame mesh. */
const CELL=112, YAW=48, COLS=20, SCALE=2.2, CENTER=.6, PITCH=.18;
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const canvases=new WeakMap();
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
function buffer(t) {
 let c=canvases.get(t.canvas);
 if(!c){c=document.createElement("canvas");c.width=c.height=CELL;canvases.set(t.canvas,c);}
 return c.getContext("2d");
}
export function drawSantaHat(t,atlas,project,unit,pose,tone,pulse) {
 const scratch=buffer(t);if(!scratch)return;
 scratch.setTransform(1,0,0,1,0,0);scratch.globalAlpha=1;scratch.globalCompositeOperation="source-over";scratch.clearRect(0,0,CELL,CELL);
 scratch.globalCompositeOperation="lighter";
 for(const [yaw,pitch,weight] of santaHatFrames(pose.yaw,pose.pitch)){
  const index=pitch*YAW+yaw;
  scratch.globalAlpha=weight;
  scratch.drawImage(atlas,index%COLS*CELL,Math.floor(index/COLS)*CELL,CELL,CELL,0,0,CELL,CELL);
 }
 scratch.globalAlpha=1;
 // Same pivot as the original renderer. Tint light is clipped to the actual
 // rendered fibres and held-out head, so a hidden pompom never lights the visor.
 const [viewYaw,viewPitch]=santaHatFrames(pose.yaw,pose.pitch)[0];
 const y=viewYaw/YAW*TAU,p=(viewPitch-2)*PITCH,x=.775,vy=-.51,z=-.015;
 const sx=Math.cos(y)*x+Math.sin(y)*Math.sin(p)*vy+Math.sin(y)*Math.cos(p)*z;
 const sy=Math.cos(p)*vy-Math.sin(p)*z;
 const px=CELL*(.5+sx/SCALE),py=CELL*(.5+(sy+CENTER)/SCALE),r=CELL*.105/SCALE;
 if(pulse>0.01){
  scratch.globalCompositeOperation="source-atop";
  const light=scratch.createRadialGradient(px-r*.2,py-r*.2,r*.04,px,py,r*1.42);
  const rgb=tone.map(Math.round).join(",");
  light.addColorStop(0,"rgba(255,255,246,"+(.78*pulse)+")");
  light.addColorStop(.40,"rgba("+rgb+","+(.79*pulse)+")");
  light.addColorStop(.76,"rgba("+rgb+","+(.55*pulse)+")");
  light.addColorStop(1,"rgba("+rgb+",0)");
  scratch.fillStyle=light;scratch.fillRect(px-r*1.5,py-r*1.5,r*3,r*3);
 }
 scratch.globalCompositeOperation="source-over";
 const origin=project(0,0,0),roll=pose.roll,cr=Math.cos(roll),sr=Math.sin(roll);
 t.save();t.setTransform(cr*pose.sx,sr*pose.sy,-sr*pose.sx,cr*pose.sy,origin[0],origin[1]);
 t.drawImage(scratch.canvas,-SCALE*unit/2,(-SCALE/2-CENTER)*unit,SCALE*unit,SCALE*unit);
 t.restore();
}
