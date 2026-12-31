import * as THREE from "three";
import type { FireRaster } from "./graphy-fire-renderer";
import type { GraphySceneOptions } from "./graphy-variant-options";

type Point={x:number;y:number};
type Loop={points:Point[];area:number};
type Solid={outer:Point[];holes:Point[][]};
export type GraphyContourMesh={solids:Solid[];threshold:number;sampleStep:number};
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const area=(p:Point[])=>p.reduce((s,v,i)=>{const q=p[(i+1)%p.length];return s+v.x*q.y-q.x*v.y;},0)/2;
const pointInside=(p:Point,poly:Point[])=>{
  let result=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    if((poly[i].y>p.y)!==(poly[j].y>p.y)&&p.x<(poly[j].x-poly[i].x)*(p.y-poly[i].y)/(poly[j].y-poly[i].y)+poly[i].x)result=!result;
  }
  return result;
};
/** Simplify closed contours without filling holes or joining independent text
 * characters. Pixel-space construction also works with raster-only brushes. */
function simplify(points:Point[],step:number){
  if(points.length<5)return points;
  const collinear=points.filter((p,i)=>{
    const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];
    return (p.x-a.x)*(b.y-p.y)!==(p.y-a.y)*(b.x-p.x);
  });
  if(collinear.length<5)return collinear;
  // Smooth a regular sampled stair-step, not the original alpha texture.
  // Actual corners and counters remain in the contour graph.
  return collinear.map((p,i)=>{
    const a=collinear[(i+collinear.length-1)%collinear.length],b=collinear[(i+1)%collinear.length];
    const t=Math.min(step*.24,Math.hypot(p.x-a.x,p.y-a.y)*.18,Math.hypot(p.x-b.x,p.y-b.y)*.18);
    const al=Math.hypot(p.x-a.x,p.y-a.y)||1,bl=Math.hypot(p.x-b.x,p.y-b.y)||1;
    return {x:p.x+t*((a.x-p.x)/al+(b.x-p.x)/bl),y:p.y+t*((a.y-p.y)/al+(b.y-p.y)/bl)};
  });
}
/** Treat alpha as an occupancy field, trace its exposed directed edges,
 * preserve enclosed holes, and separate diagonal-only touching islands.
 * Sampling is bounded for mobile; high-res surface colour stays in a texture.
 */
export function traceGraphyAlpha(data:Uint8ClampedArray,w:number,h:number):GraphyContourMesh {
  let max=0;
  for(let i=3;i<data.length;i+=4)max=Math.max(max,data[i]);
  const threshold=Math.max(6,Math.min(92,Math.round(max*.30)));
  const step=Math.max(1,Math.ceil(Math.max(w,h)/256));
  const gw=Math.ceil(w/step),gh=Math.ceil(h/step),ink=new Uint8Array(gw*gh);
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++){
    let sum=0,n=0;
    const x0=x*step,y0=y*step;
    for(let j=y0;j<Math.min(y0+step,h);j++)for(let i=x0;i<Math.min(x0+step,w);i++) {
      sum+=data[(j*w+i)*4+3];n++;
    }
    if(sum/Math.max(1,n)>=threshold)ink[y*gw+x]=1;
  }
  const isInk=(x:number,y:number)=>x>=0&&x<gw&&y>=0&&y<gh&&ink[y*gw+x]===1;
  type Edge={a:number;b:number;dir:number;used:boolean};
  const edges:Edge[]=[],next=new Map<number,Edge[]>(),pitch=gw+1;
  const add=(x:number,y:number,xx:number,yy:number,dir:number)=>{
    const edge={a:y*pitch+x,b:yy*pitch+xx,dir,used:false};
    edges.push(edge);const links=next.get(edge.a);if(links)links.push(edge);else next.set(edge.a,[edge]);
  };
  for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)if(isInk(x,y)){
    if(!isInk(x,y-1))add(x,y,x+1,y,0);
    if(!isInk(x+1,y))add(x+1,y,x+1,y+1,1);
    if(!isInk(x,y+1))add(x+1,y+1,x,y+1,2);
    if(!isInk(x-1,y))add(x,y+1,x,y,3);
  }
  const loops:Loop[]=[];
  // Right turn first: prevents a self-intersecting contour where two pixels
  // only touch diagonally. Every edge belongs to exactly one directed loop.
  const rank=[1,0,3,2];
  for(const start of edges){
    if(start.used)continue;
    let edge:Edge|undefined=start,closed=false;const points:Point[]=[];
    while(edge&&!edge.used){
      const a=edge.a,b=edge.b,dir=edge.dir;edge.used=true;
      points.push({x:Math.min(w,(a%pitch)*step),y:Math.min(h,Math.floor(a/pitch)*step)});
      if(b===start.a){closed=true;break;}
      const following:Edge[]=(next.get(b)??[]).filter(e=>!e.used);
      following.sort((l,r)=>rank.indexOf((l.dir-dir+4)%4)-rank.indexOf((r.dir-dir+4)%4));
      edge=following[0];
    }
    if(!closed||points.length<4)continue;
    const s=simplify(points,step),a=area(s);
    if(Math.abs(a)>=step*step*.70)loops.push({points:s,area:a});
  }
  const solids=loops.filter(l=>l.area>0).sort((a,b)=>b.area-a.area).map(l=>({outer:l.points,holes:[] as Point[][]}));
  for(const l of loops.filter(l=>l.area<0)){
    // Choose the smallest containing outer, including nested islands.
    let parent:Solid|undefined;
    for(let i=solids.length-1;i>=0;i--)if(pointInside(l.points[0],solids[i].outer)){parent=solids[i];break;}
    if(parent)parent.holes.push(l.points);
  }
  return {solids,threshold,sampleStep:step};
}

function settings(scene?:GraphySceneOptions):Required<GraphySceneOptions>{
  return {depth:clamp(scene?.depth??35,0,100),bevel:clamp(scene?.bevel??24,0,100),
    yaw:clamp(scene?.yaw??14,-180,180),pitch:clamp(scene?.pitch??10,-85,85),
    light:clamp(scene?.light??62,0,100),lightAngle:clamp(scene?.lightAngle??315,0,360),
    roughness:clamp(scene?.roughness??40,0,100)};
}
const radians=Math.PI/180;
export type Graphy3DScene={
  canvas:HTMLCanvasElement;
  update(scene?:GraphySceneOptions):void;
  resize(width:number,height:number,pixelRatio?:number):void;
  render():void;
  dispose():void;
};
/** 3D authoring scene. The alpha silhouette produces real extruded face,
 * sidewalls, counters and bevel geometry; the original raster is a texture
 * at full resolution. It is not a flat CSS transform of the PNG.
 * There is no continuous RAF, unless the caller is actively orbiting.
 */
export function createGraphy3DScene(raster:FireRaster,initial?:GraphySceneOptions,target?:HTMLCanvasElement):Graphy3DScene|null{
  if(typeof document==="undefined")return null;
  const source=raster.canvas,w=source.width,h=source.height;
  if(!w||!h)return null;
  const ctx=source.getContext("2d",{willReadFrequently:true});if(!ctx)return null;
  const {data}=ctx.getImageData(0,0,w,h);
  const traced=traceGraphyAlpha(data,w,h);if(!traced.solids.length)return null;
  const renderer=new THREE.WebGLRenderer({canvas:target,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:"low-power"});
  renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;
  const world=new THREE.Scene(),camera=new THREE.OrthographicCamera(-w/2,w/2,h/2,-h/2,.1,1e5);
  const radius=Math.max(w,h)*3.1;
  // Face UV coordinates refer to the same high-resolution raster even when
  // the projected outline was sampled for mesh generation.
  const uvPoint=(p:Point)=>new THREE.Vector2(p.x-w*.5,h*.5-p.y);
  const shapes=traced.solids.map(s=>{
    const outer=new THREE.Shape(s.outer.map(uvPoint));
    for(const hole of s.holes)outer.holes.push(new THREE.Path(hole.map(uvPoint)));
    return outer;
  });
  const tex=new THREE.CanvasTexture(source);tex.colorSpace=THREE.SRGBColorSpace;
  tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;tex.minFilter=THREE.LinearFilter;tex.magFilter=THREE.LinearFilter;
  tex.generateMipmaps=false;
  // Match sidewalls to the original optical/material family, not a universal
  // plastic black. A fully transparent source pixel never biases the mean.
  let red=0,green=0,blue=0,count=0;
  for(let i=0;i<data.length;i+=20)if(data[i+3]>traced.threshold){
    const a=data[i+3]/255;red+=a*data[i];green+=a*data[i+1];blue+=a*data[i+2];count+=a;
  }
  const sideColor=new THREE.Color().setRGB(red/Math.max(1,count)/255,green/Math.max(1,count)/255,blue/Math.max(1,count)/255,THREE.SRGBColorSpace);
  // Dilate colour into transparent samples near the contour, then make the
  // side atlas opaque. Edge UVs follow the texture (e.g. dark charcoal or
  // hot orange in the same stroke), instead of producing a beige block or
  // sampling transparent-black at the sidewall.
  const atlas=document.createElement("canvas");atlas.width=w;atlas.height=h;
  const ac=atlas.getContext("2d")!;
  const sideImage=ac.createImageData(w,h),sd=sideImage.data,distance=new Float32Array(w*h);
  const nearest=new Int32Array(w*h);nearest.fill(-1);distance.fill(1e6);
  for(let i=0;i<w*h;i++)if(data[i*4+3]>=traced.threshold){nearest[i]=i;distance[i]=0;}
  const propagate=(i:number,j:number,delta:number)=>{if(j>=0&&j<w*h&&distance[j]+delta<distance[i]){distance[i]=distance[j]+delta;nearest[i]=nearest[j];}};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x;if(x>0)propagate(i,i-1,1);if(y>0)propagate(i,i-w,1);
    if(x>0&&y>0)propagate(i,i-w-1,1.414);if(x<w-1&&y>0)propagate(i,i-w+1,1.414);
  }
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){
    const i=y*w+x;if(x<w-1)propagate(i,i+1,1);if(y<h-1)propagate(i,i+w,1);
    if(x<w-1&&y<h-1)propagate(i,i+w+1,1.414);if(x>0&&y<h-1)propagate(i,i+w-1,1.414);
  }
  for(let i=0;i<w*h;i++){
    const j=nearest[i],k=i*4;
    sd[k]=j>=0?data[j*4]:red/Math.max(1,count);
    sd[k+1]=j>=0?data[j*4+1]:green/Math.max(1,count);
    sd[k+2]=j>=0?data[j*4+2]:blue/Math.max(1,count);
    sd[k+3]=255;
  }
  ac.putImageData(sideImage,0,0);
  const sideTex=new THREE.CanvasTexture(atlas);sideTex.colorSpace=THREE.SRGBColorSpace;
  sideTex.minFilter=THREE.LinearFilter;sideTex.magFilter=THREE.LinearFilter;sideTex.generateMipmaps=false;
  const face=new THREE.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.10,transparent:true,alphaTest:.018,side:THREE.FrontSide,depthWrite:true});
  const sides=new THREE.MeshStandardMaterial({map:sideTex,color:new THREE.Color(0xdedede).lerp(sideColor,.11),roughness:.45,metalness:.08});
  const fill=new THREE.HemisphereLight(0xffffff,0xb0a4a0,1.25),key=new THREE.DirectionalLight(0xfff5e9,2.1);
  const rim=new THREE.DirectionalLight(0xc8dbff,.48);rim.position.set(-w*.45,h*.6,-radius*.35);
  world.add(fill,key,rim);
  let mesh:THREE.Mesh<THREE.ExtrudeGeometry,THREE.MeshStandardMaterial[]>|undefined;
  let last:Required<GraphySceneOptions>|undefined,closed=false,aspect=w/h;
  const updateCamera=(value:Required<GraphySceneOptions>)=>{
    const ya=value.yaw*radians,pi=value.pitch*radians;
    camera.position.set(radius*Math.sin(ya)*Math.cos(pi),radius*Math.sin(pi),radius*Math.cos(ya)*Math.cos(pi));
    camera.lookAt(0,0,0);camera.updateMatrixWorld();
    // Keep the entire rotated volume within the original crop. Projection
    // uses the same framing in the viewport and in the raster bake.
    const box=mesh?.geometry.boundingBox;
    let projectedX=0,projectedY=0;
    if(box)for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
      const local=new THREE.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse);
      projectedX=Math.max(projectedX,Math.abs(local.x));projectedY=Math.max(projectedY,Math.abs(local.y));
    }
    const span=Math.max(w/aspect,h,projectedX*2.04/aspect,projectedY*2.04);
    camera.left=-span*aspect*.5;camera.right=span*aspect*.5;camera.top=span*.5;camera.bottom=-span*.5;
    camera.near=.1;camera.far=radius*4;camera.updateProjectionMatrix();
  };
  const update=(scene?:GraphySceneOptions)=>{
    if(closed)return;
    const v=settings(scene);
    if(!mesh||v.depth!==last?.depth||v.bevel!==last?.bevel){
      if(mesh){world.remove(mesh);mesh.geometry.dispose();}
      const glyphScale=Math.max(5,Math.min(h,w)),depth=Math.max(.01,glyphScale*.34*v.depth/100);
      // Capped against the sampling scale and extrusion depth: a large bevel
      // must not swallow thin stems or counters.
      const bevel=Math.min(depth*.23,Math.max(traced.sampleStep*.70,glyphScale*.014)*v.bevel/100);
      const geometry=new THREE.ExtrudeGeometry(shapes,{depth,steps:1,curveSegments:1,
        bevelEnabled:bevel>.1,bevelThickness:bevel*.7,bevelSize:bevel,bevelSegments:2});
      const position=geometry.getAttribute("position"),uv=geometry.getAttribute("uv");
      for(let i=0;i<position.count;i++){
        uv.setXY(i,clamp((position.getX(i)+w*.5)/w,0,1),clamp((position.getY(i)+h*.5)/h,0,1));
      }
      uv.needsUpdate=true;geometry.translate(0,0,-depth*.5);geometry.computeBoundingBox();
      mesh=new THREE.Mesh(geometry,[face,sides]);world.add(mesh);
    }
    face.roughness=sides.roughness=.07+.91*v.roughness/100;
    face.metalness=.12*(1-v.roughness/100);sides.metalness=.22*(1-v.roughness/100);
    const a=v.lightAngle*radians;
    key.position.set(Math.cos(a)*radius*.56,Math.sin(a)*radius*.56,radius*.70);
    key.intensity=.35+v.light*.03;fill.intensity=.48+v.light*.009;rim.intensity=.22+v.light*.004;
    updateCamera(v);last=v;
  };
  const resize=(width:number,height:number,pixelRatio=1)=>{
    if(closed)return;
    const ww=Math.max(1,Math.round(width)),hh=Math.max(1,Math.round(height));
    aspect=ww/hh;renderer.setPixelRatio(clamp(pixelRatio,1,2));renderer.setSize(ww,hh,false);
    updateCamera(last??settings(initial));
  };
  const render=()=>{if(!closed)renderer.render(world,camera);};
  const dispose=()=>{
    if(closed)return;closed=true;
    mesh?.geometry.dispose();face.dispose();sides.dispose();tex.dispose();sideTex.dispose();renderer.dispose();
    // In authoring mode there is only one active context, and leaving the
    // mode explicitly releases it. No WebGL animation or memory remains.
    renderer.forceContextLoss();
  };
  try{update(initial);resize(w,h);render();}
  catch(e){dispose();throw e;}
  return {canvas:renderer.domElement,update,resize,render,dispose};
}
/** Produce a transparent 2D snapshot from the identical scene/material/light
 * implementation used by the live 3D authoring view. The editor can keep the
 * 2D artifact after the WebGL context has been fully released. */
export function renderGraphy3D(raster:FireRaster,scene?:GraphySceneOptions):FireRaster{
  if(typeof document==="undefined")return raster;
  let view:Graphy3DScene|null=null;
  try{
    view=createGraphy3DScene(raster,scene);if(!view)return raster;
    const c=document.createElement("canvas");c.width=raster.canvas.width;c.height=raster.canvas.height;
    const ctx=c.getContext("2d");if(!ctx)return raster;
    view.render();ctx.drawImage(view.canvas,0,0);
    // A failed/lost graphics context must not replace a valid text raster
    // with a silent transparent image.
    if(!ctx.getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0))return raster;
    return {...raster,canvas:c};
  }catch{return raster;}
  finally{view?.dispose();}
}
