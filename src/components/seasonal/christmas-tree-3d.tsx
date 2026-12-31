"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type * as Three from "three";
import {Bell,Circle,Gift,Lightbulb,Minus,Rotate3D,Star,Maximize2,Minimize2} from "lucide-react";
import styles from "./christmas-tree-3d.module.css";

type TModule=typeof import("three");
type Decoration="ruby"|"gold"|"ice"|"star"|"bell"|"gift";
type Tool="orbit"|"light"|"remove"|Decoration;
type Anchor={id:number;position:Three.Vector3;azimuth:number};
type Ornament={anchor:number;kind:Decoration;group:Three.Group};
type LightData={anchor:number;position:Three.Vector3;on:boolean;color:Three.Color};
type Saved={ornaments:Record<number,Decoration>;offLights:number[]};
type TreeStatus={ornaments:number;lit:number;totalLights:number;anchor:number;slots:number;message:string};
type TreeEngine={
  setTool:(tool:Tool)=>void;setMotion:(value:boolean)=>void;zoom:(delta:number)=>void;orbit:(dx:number,dy:number)=>void;resetView:()=>void;
  cycle:(step:number)=>void;apply:()=>void;removeSelected:()=>void;toggleAll:()=>void;shake:()=>void;dispose:()=>void;
};
export type ChristmasTreeProps={animated?:boolean;onShake?:()=>void;className?:string};

const TAU=Math.PI*2;
const SAVE_KEY="rf-christmas-tree-3d-v1";
const decorations:Record<Decoration,{label:string;color:string}>={
  ruby:{label:"Bola carmim",color:"#d24b52"},gold:{label:"Bola dourada",color:"#e3b96b"},ice:{label:"Bola de gelo",color:"#9ad3e6"},
  star:{label:"Estrela",color:"#f5cf77"},bell:{label:"Sino",color:"#e7b66d"},gift:{label:"Presente",color:"#a34a5e"},
};
const isDecoration=(tool:Tool|string):tool is Decoration=>Object.prototype.hasOwnProperty.call(decorations,tool);
const tools:readonly {id:Tool;label:string;Icon:typeof Circle}[]=[
  {id:"orbit",label:"Girar árvore",Icon:Rotate3D},{id:"ruby",label:"Bola carmim",Icon:Circle},{id:"gold",label:"Bola dourada",Icon:Circle},
  {id:"ice",label:"Bola de gelo",Icon:Circle},{id:"star",label:"Estrela",Icon:Star},{id:"bell",label:"Sino",Icon:Bell},
  {id:"gift",label:"Presente",Icon:Gift},{id:"light",label:"Acender/apagar luz",Icon:Lightbulb},{id:"remove",label:"Retirar enfeite",Icon:Minus},
];
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
export function treeRandom(seed:number){
  return ()=>{
    seed+=0x6D2B79F5;
    let t=seed;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
/** Preserve decorating progress when the seasonal panel is closed/reopened.
 * The stored data is only local branch indexes, ornament names and lights. */
export function parseTreeDecor(value:unknown):Saved|null{
  if(!value||typeof value!=="object")return null;
  const raw=value as Partial<Saved>;
  if(!raw.ornaments||typeof raw.ornaments!=="object"||!Array.isArray(raw.offLights))return null;
  const entries=Object.entries(raw.ornaments).filter(([id,kind])=>/^\d{1,4}$/.test(id)&&Number(id)<1000&&isDecoration(kind));
  return {ornaments:Object.fromEntries(entries) as Record<number,Decoration>,offLights:raw.offLights.filter(n=>Number.isInteger(n)&&n>=0&&n<1000)};
}
function loadDecor():Saved|null{
  try{return parseTreeDecor(JSON.parse(localStorage.getItem(SAVE_KEY)??"null"));}catch{return null;}
}
function saveDecor(value:Saved){try{localStorage.setItem(SAVE_KEY,JSON.stringify(value));}catch{/* Optional device persistence. */}}
type Segment={a:Three.Vector3;b:Three.Vector3;radius:number;color:Three.Color};

/** Generate fir architecture first: tapered central trunk, irregular whorls
 * of primary branches, flattened lateral shoots, then outward-pointing
 * conical needles. All needles/twigs are real 3D geometry in instanced batches. */
function buildFir(T:TModule,tree:Three.Group){
  const rand=treeRandom(712205),wood:Segment[]=[],needles:Segment[]=[],anchors:Anchor[]=[],snow:Three.Vector3[]=[];
  const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const greens=[0x153c28,0x245638,0x356f48,0x4c8356,0x1a4731].map(x=>new T.Color(x));
  const browns=[0x68452d,0x563b2a,0x7a5333].map(x=>new T.Color(x));
  const segment=(a:Three.Vector3,b:Three.Vector3,radius:number,color:Three.Color)=>wood.push({a:a.clone(),b:b.clone(),radius,color});
  function foliage(a:Three.Vector3,b:Three.Vector3,density:number,shade:number){
    const axis=b.clone().sub(a),length=axis.length(),unit=axis.clone().normalize();
    const side=vec(-unit.z,0,unit.x).normalize();if(side.lengthSq()<.1)side.set(1,0,0);
    const up=unit.clone().cross(side).normalize(),count=Math.max(4,Math.round(length*density));
    for(let i=0;i<count;i++){
      const t=(i+.16+rand()*.72)/count,start=a.clone().lerp(b,t);
      // Needles rotate around each shoot rather than repeat leaves on one
      // billboard. Upward/backward variations read as a real spruce spray.
      for(let j=0;j<5;j++){
        const angle=j*TAU/5+(rand()-.5)*.75+i*.17;
        const direction=unit.clone().multiplyScalar(.25+rand()*.46).addScaledVector(side,Math.cos(angle)).addScaledVector(up,Math.sin(angle)*.72).normalize();
        const len=(.105+rand()*.10)*(1-.25*t)*(shade<.3?.87:1);
        const tint=greens[Math.floor(rand()*greens.length)].clone().multiplyScalar(.84+shade*.24+rand()*.14);
        needles.push({a:start.clone(),b:start.clone().addScaledVector(direction,len),radius:.0075+rand()*.0035,color:tint});
      }
    }
  }
  const H=4.56,levels=13;
  // Irregular taper and segmented trunk; some bark remains visible near the base.
  for(let i=0;i<13;i++){
    const y0=.05+i*H/13,y1=.05+(i+1)*H/13;
    segment(vec(Math.sin(i*.36)*.025,y0,Math.cos(i*.47)*.018),vec(Math.sin((i+1)*.36)*.025,y1,Math.cos((i+1)*.47)*.018),.115*(1-i/16),browns[i%3]);
  }
  for(let level=0;level<levels;level++){
    const f=level/(levels-1),y=.61+f*3.70;
    const radial=(1.64*(1-f)**.84+.105)*(level===0?.93:1);
    const branchCount=Math.max(5,Math.round(10-4*f)),phase=level*2.399;
    for(let k=0;k<branchCount;k++){
      const angle=phase+k*TAU/branchCount+(rand()-.5)*.24,axis=vec(Math.cos(angle),0,Math.sin(angle)),side=vec(-axis.z,0,axis.x);
      const len=radial*(.85+rand()*.27),rise=.06+.16*f,dip=.075+rand()*.08;
      const root=vec(0,y+(rand()-.5)*.11,0),mid=root.clone().addScaledVector(axis,len*.52).add(vec(0,-dip,0));
      const tip=root.clone().addScaledVector(axis,len).add(vec(0,rise-dip*.26,0)).addScaledVector(side,(rand()-.5)*.14);
      segment(root,mid,.032*(1-f*.63),browns[0]);segment(mid,tip,.021*(1-f*.69),browns[1]);
      foliage(mid,tip,28,1-f*.24);
      const shoots=Math.max(5,Math.round(11-5*f));
      for(let i=0;i<shoots;i++){
        const t=.12+i/(shoots-1)*.80;
        const base=t<.52?root.clone().lerp(mid,t/.52):mid.clone().lerp(tip,(t-.52)/.48);
        for(const sign of [-1,1]){
          const shootLen=(.17+.31*len)*(1-t*.63)*(.84+rand()*.25);
          const q=base.clone().addScaledVector(axis,shootLen*(.40+rand()*.24)).addScaledVector(side,sign*shootLen*.83).add(vec(0,.05+rand()*.11,0));
          segment(base,q,.011*(1-f*.55),browns[2]);foliage(base,q,29,1-f*.18);
          const node=base.clone().lerp(q,.54);
          const secondary=q.clone().lerp(base,.29).addScaledVector(axis,shootLen*.32).addScaledVector(side,sign*shootLen*.17).add(vec(0,.08,0));
          segment(node,secondary,.0055,browns[1]);foliage(node,secondary,23,.75);
          if(i===Math.floor(shoots*.75)&&sign===1&&rand()>.56)snow.push(q.clone().add(vec(0,.032,0)));
        }
      }
      // Each primary branch has two actual reachable hanging points near its
      // tip and a lateral shoot. Anchor spheres are only used for raycasting.
      const at=mid.clone().lerp(tip,.80);anchors.push({id:anchors.length,position:at,azimuth:angle});
      if(level<10){const near=mid.clone().lerp(tip,.32).addScaledVector(side,.17*(1-f*.5));anchors.push({id:anchors.length,position:near,azimuth:angle+.14});}
    }
  }
  // Terminal leader and short shoots complete the taper naturally.
  const top=vec(0,4.63,0);
  for(let j=0;j<8;j++){
    const angle=j*TAU/8,len=.18+rand()*.08,a=vec(0,4.28+rand()*.15,0),b=vec(Math.cos(angle)*len,4.51+rand()*.11,Math.sin(angle)*len);
    segment(a,b,.008,browns[2]);foliage(a,b,32,.9);
  }
  foliage(vec(0,4.31,0),top,30,.85);

  const matrix=new T.Matrix4(),rotation=new T.Quaternion(),up=new T.Vector3(0,1,0),delta=vec(),midpoint=vec(),scale=vec();
  function instances(items:Segment[],geometry:Three.BufferGeometry,roughness:number,matte=false){
    // Needles are tiny matte spruce surfaces: a diffuse material avoids an
    // expensive per-fragment metallic BRDF without removing any geometry.
    // Glossy ornaments and the metal star/lights keep their own materials.
    const material=matte?new T.MeshLambertMaterial({color:0xffffff}):new T.MeshStandardMaterial({color:0xffffff,roughness,metalness:0});
    const mesh=new T.InstancedMesh(geometry,material,items.length);
    items.forEach((s,i)=>{
      delta.subVectors(s.b,s.a);const length=delta.length();midpoint.addVectors(s.a,s.b).multiplyScalar(.5);
      rotation.setFromUnitVectors(up,delta.normalize());scale.set(s.radius,length,s.radius);
      matrix.compose(midpoint,rotation,scale);mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,s.color);
    });
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();tree.add(mesh);return mesh;
  }
  instances(wood,new T.CylinderGeometry(.62,1,1,6,1),.93);
  // The compact needle cone has a true tubular cross-section and pointed tip.
  // Needle backs use the material’s default face culling; their hidden base caps are omitted. All needles use only one draw call.
  instances(needles,new T.ConeGeometry(1,1,3,1,true),.81,true);
  if(snow.length){
    const snowMesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0xe2eef0,roughness:.93}),snow.length);
    const dummy=new T.Object3D();
    snow.forEach((p,i)=>{dummy.position.copy(p);dummy.scale.set(.07+rand()*.085,.023+rand()*.018,.06+rand()*.09);dummy.rotation.set(.12,rand()*TAU,.08);dummy.updateMatrix();snowMesh.setMatrixAt(i,dummy.matrix);});
    tree.add(snowMesh);
  }
  return {anchors,needleCount:needles.length,woodCount:wood.length};
}
function starGeometry(T:TModule,r:number){
  const shape=new T.Shape();
  for(let i=0;i<10;i++){const a=PIHalf()+i*TAU/10,rad=i%2?r*.45:r,x=Math.cos(a)*rad,y=Math.sin(a)*rad;if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);}
  shape.closePath();
  return new T.ExtrudeGeometry(shape,{depth:r*.18,bevelEnabled:true,bevelThickness:r*.08,bevelSize:r*.06,bevelSegments:2,steps:1});
}
function PIHalf(){return Math.PI/2;}
function createTextures(T:TModule){
  const c=document.createElement("canvas");c.width=c.height=64;const ctx=c.getContext("2d");
  if(ctx){const grad=ctx.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,"rgba(255,255,255,.88)");grad.addColorStop(.25,"rgba(255,255,255,.35)");grad.addColorStop(1,"rgba(255,255,255,0)");ctx.fillStyle=grad;ctx.fillRect(0,0,64,64);}
  const glow=new T.CanvasTexture(c);glow.colorSpace=T.SRGBColorSpace;
  const shadow=document.createElement("canvas");shadow.width=shadow.height=128;const q=shadow.getContext("2d");
  if(q){const g=q.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,"rgba(0,0,0,.64)");g.addColorStop(.52,"rgba(0,0,0,.34)");g.addColorStop(1,"rgba(0,0,0,0)");q.fillStyle=g;q.fillRect(0,0,128,128);}
  const contact=new T.CanvasTexture(shadow);contact.colorSpace=T.SRGBColorSpace;
  return {glow,contact};
}
function ornamentsFactory(T:TModule){
  const material=(color:number,metalness=.38,roughness=.18)=>new T.MeshStandardMaterial({color,metalness,roughness});
  const metals={gold:material(0xe2b65d,.65,.22),silver:material(0xc1d3d9,.53,.2),red:material(0xb62632,.42,.18),ice:material(0x76bcd5,.33,.17)};
  const sphere=new T.SphereGeometry(.128,18,12),cap=new T.CylinderGeometry(.03,.036,.032,10),ring=new T.TorusGeometry(.022,.006,5,10);
  const band=new T.TorusGeometry(.125,.006,6,24),star=starGeometry(T,.15);
  const bell=new T.LatheGeometry([new T.Vector2(.03,.135),new T.Vector2(.056,.112),new T.Vector2(.072,.045),new T.Vector2(.11,-.042),new T.Vector2(.13,-.07),new T.Vector2(.105,-.084)],16);
  const clapper=new T.SphereGeometry(.025,10,8),box=new T.BoxGeometry(.19,.18,.19),ribbon=new T.BoxGeometry(.041,.187,.195),loop=new T.TorusGeometry(.041,.009,6,12);
  const ribbonMaterial=material(0xeac36b,.45,.3),giftMaterial=material(0xb94451,.12,.52);
  const extras={sphere,cap,ring,band,star,bell,clapper,box,ribbon,loop};
  function make(kind:Decoration){
    const g=new T.Group(),shell=kind==="ruby"?metals.red:kind==="ice"?metals.ice:metals.gold;
    if(kind==="ruby"||kind==="gold"||kind==="ice"){
      g.add(new T.Mesh(sphere,shell));
      const c=new T.Mesh(cap,metals.gold);c.position.y=.143;g.add(c);
      const h=new T.Mesh(ring,metals.gold);h.position.y=.174;g.add(h);
      const b=new T.Mesh(band,kind==="ice"?metals.silver:metals.gold);b.rotation.x=Math.PI*.5;g.add(b);
    }else if(kind==="star"){
      const x=new T.Mesh(star,metals.gold);x.position.z=-.013;g.add(x);
    }else if(kind==="bell"){
      g.add(new T.Mesh(bell,metals.gold));const cl=new T.Mesh(clapper,metals.silver);cl.position.y=-.092;g.add(cl);
      const h=new T.Mesh(ring,metals.gold);h.position.y=.165;g.add(h);
    }else{
      g.add(new T.Mesh(box,giftMaterial));const r1=new T.Mesh(ribbon,ribbonMaterial),r2=new T.Mesh(ribbon,ribbonMaterial);r2.rotation.y=Math.PI*.5;
      g.add(r1,r2);for(const sign of [-1,1]){const l=new T.Mesh(loop,ribbonMaterial);l.position.set(sign*.033,.113,0);l.rotation.z=sign*.47;l.scale.set(1,.63,1);g.add(l);}
    }
    return g;
  }
  const dispose=()=>{for(const geo of Object.values(extras))geo.dispose();for(const mat of [...Object.values(metals),ribbonMaterial,giftMaterial])mat.dispose();};
  return {make,dispose};
}

function makeTreeEngine(T:TModule,canvas:HTMLCanvasElement,host:HTMLElement,animated:boolean,onStatus:(status:TreeStatus)=>void,onShake:()=>void,onFailure:()=>void,onReady:()=>void):TreeEngine{
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"low-power",preserveDrawingBuffer:false});
  try {
  renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,1,.1,60),tree=new T.Group();scene.add(tree);
  scene.add(new T.HemisphereLight(0xdbe9e7,0x657c61,2.4));
  const key=new T.DirectionalLight(0xffe7bd,3.2);key.position.set(3,6,5);scene.add(key);
  const fill=new T.DirectionalLight(0xa9d6f0,1.5);fill.position.set(-3,3,2);scene.add(fill);
  const rim=new T.DirectionalLight(0xe3d4ac,1.9);rim.position.set(1,5,-4);scene.add(rim);
  const textures=createTextures(T),shadow=new T.Mesh(new T.PlaneGeometry(4.2,4.2),new T.MeshBasicMaterial({map:textures.contact,transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=-.025;scene.add(shadow);
  // A real potted base and warm brass rim anchor the tree visually.
  const pot=new T.Mesh(new T.CylinderGeometry(.40,.31,.35,24),new T.MeshStandardMaterial({color:0x3e3229,roughness:.53,metalness:.1}));
  pot.position.y=.175;tree.add(pot);
  const rimPot=new T.Mesh(new T.TorusGeometry(.39,.025,8,30),new T.MeshStandardMaterial({color:0xb49b68,metalness:.45,roughness:.36}));rimPot.rotation.x=Math.PI/2;rimPot.position.y=.348;tree.add(rimPot);
  const soil=new T.Mesh(new T.CircleGeometry(.371,24),new T.MeshStandardMaterial({color:0x241a14,roughness:1}));soil.rotation.x=-Math.PI/2;soil.position.y=.35;tree.add(soil);
  const {anchors,needleCount}=buildFir(T,tree);
  const dustGeometry=new T.BufferGeometry(),dustPositions=new Float32Array(52*3),dustOrigins:Three.Vector3[]=[],dustRandom=treeRandom(711);
  const dustMaterial=new T.PointsMaterial({color:0xf1f6ff,size:.026,map:textures.glow,transparent:true,opacity:.9,depthWrite:false});
  const dust=new T.Points(dustGeometry,dustMaterial);dustGeometry.setAttribute("position",new T.BufferAttribute(dustPositions,3));dust.frustumCulled=false;dust.visible=false;scene.add(dust);
  const topper=new T.Mesh(starGeometry(T,.29),new T.MeshStandardMaterial({color:0xffd18a,metalness:.56,roughness:.20,emissive:0x70451a,emissiveIntensity:.28}));
  topper.position.set(0,4.83,-.018);tree.add(topper);
  const ornaments=new Map<number,Ornament>(),factory=ornamentsFactory(T),saved=loadDecor(),dummy=new T.Object3D();
  const pickMaterial=new T.MeshBasicMaterial({visible:false});
  const anchorHit=new T.InstancedMesh(new T.SphereGeometry(.20,8,6),pickMaterial,anchors.length);
  anchors.forEach((a,i)=>{dummy.position.copy(a.position);dummy.scale.setScalar(1);dummy.updateMatrix();anchorHit.setMatrixAt(i,dummy.matrix);});anchorHit.computeBoundingSphere();tree.add(anchorHit);
  const lights:LightData[]=[];
  for(let i=0;i<anchors.length;i+=4){
    const anchor=anchors[i],position=anchor.position.clone().add(new T.Vector3(Math.cos(anchor.azimuth)*.06,.065,Math.sin(anchor.azimuth)*.06));
    const hue=i%12===0?0xffcc73:i%12===4?0xd7f3ff:0xe67a61;
    lights.push({anchor:anchor.id,position,on:!(saved?.offLights.includes(lights.length)),color:new T.Color(hue)});
  }
  const bulbs=new T.InstancedMesh(new T.SphereGeometry(.052,10,8),new T.MeshBasicMaterial({color:0xffffff}),lights.length);
  const bulbHits=new T.InstancedMesh(new T.SphereGeometry(.12,8,6),pickMaterial,lights.length);
  const glowGeometry=new T.BufferGeometry(),glowPositions=new Float32Array(lights.length*3),glowColors=new Float32Array(lights.length*3);
  const glowMaterial=new T.PointsMaterial({map:textures.glow,color:0xffffff,vertexColors:true,size:.26,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending});
  const glowPoints=new T.Points(glowGeometry,glowMaterial);
  lights.forEach((l,i)=>{dummy.position.copy(l.position);dummy.scale.setScalar(1);dummy.updateMatrix();bulbs.setMatrixAt(i,dummy.matrix);bulbHits.setMatrixAt(i,dummy.matrix);l.position.toArray(glowPositions,i*3);});
  glowGeometry.setAttribute("position",new T.BufferAttribute(glowPositions,3));glowGeometry.setAttribute("color",new T.BufferAttribute(glowColors,3));
  bulbs.computeBoundingSphere();bulbHits.computeBoundingSphere();tree.add(bulbs,bulbHits,glowPoints);
  function refreshLights(){
    lights.forEach((l,i)=>{const color=l.on?l.color:new T.Color(0x343b38);bulbs.setColorAt(i,color);(l.on?l.color:new T.Color(0)).toArray(glowColors,i*3);});
    if(bulbs.instanceColor)bulbs.instanceColor.needsUpdate=true;glowGeometry.attributes.color.needsUpdate=true;
  }
  refreshLights();
  // A fine metallic chain sweeps between branch tips. It's a single real
  // curved tube rather than a flat painted strip.
  const garlandPoints:Three.Vector3[]=[];
  for(let i=0;i<=180;i++){
    const t=i/180,r=(1.54*(1-t)**.83+.10),a=t*TAU*5.3;garlandPoints.push(new T.Vector3(Math.cos(a)*r,.53+t*3.75,Math.sin(a)*r));
  }
  const garland=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(garlandPoints),180,.009,5,false),new T.MeshStandardMaterial({color:0xb69b58,metalness:.7,roughness:.37}));tree.add(garland);
  const marker=new T.Mesh(new T.TorusGeometry(.155,.009,6,24),new T.MeshBasicMaterial({color:0xffd7a0,transparent:true,opacity:.9,depthTest:false}));
  marker.visible=false;marker.renderOrder=500;tree.add(marker);
  const ray=new T.Raycaster(),screen=new T.Vector2(),project=new T.Vector3(),target=new T.Vector3(0,2.54,0);
  let yaw=.56,pitch=.13,zoom=1,baseDistance=8.2,visible=true,renderFrame=0,disposed=false,shakeStarted=0,firstDraw=true,lastShakeFrame=0;
  let tool:Tool="orbit",selected=anchors.findIndex(a=>a.position.z>1),selection=false,allowMotion=animated;
  if(selected<0)selected=0;
  const defaultKinds:Decoration[]=["ruby","gold","ice","bell","gift","star"];
  function positionOrnament(group:Three.Group,id:number){
    const a=anchors[id];group.position.copy(a.position).add(new T.Vector3(Math.cos(a.azimuth)*.065,-.145,Math.sin(a.azimuth)*.065));group.rotation.y=a.azimuth*.55;
  }
  function install(id:number,kind:Decoration){
    if(!anchors[id])return;
    const previous=ornaments.get(id);if(previous)tree.remove(previous.group);
    if(ornaments.size>=48&&!previous)return;
    const group=factory.make(kind);positionOrnament(group,id);group.userData.anchor=id;
    group.traverse(o=>{o.userData.ornamentAnchor=id;});tree.add(group);ornaments.set(id,{anchor:id,kind,group});
  }
  if(saved){for(const [id,kind] of Object.entries(saved.ornaments))install(Number(id),kind);}
  else for(let i=0;i<12;i++){const id=Math.min(anchors.length-1,Math.floor((i+.45)*anchors.length/12));install(id,defaultKinds[i%defaultKinds.length]);}
  const persist=()=>saveDecor({ornaments:Object.fromEntries(Array.from(ornaments,([id,o])=>[id,o.kind])),offLights:lights.map((l,i)=>l.on?-1:i).filter(i=>i>=0)});
  function report(message=""){
    const chosen=ornaments.get(selected)?.group.position??anchors[selected].position;
    tree.updateMatrixWorld(true);project.copy(chosen);tree.localToWorld(project);project.project(camera);
    host.dataset.selectedX=String((project.x+1)*.5);host.dataset.selectedY=String((1-project.y)*.5);
    onStatus({ornaments:ornaments.size,lit:lights.filter(l=>l.on).length,totalLights:lights.length,anchor:selected,slots:anchors.length,message});
  }
  function cameraPosition(){
    const d=baseDistance*zoom,cp=Math.cos(pitch);camera.position.set(target.x+d*cp*Math.sin(yaw),target.y+d*Math.sin(pitch),target.z+d*cp*Math.cos(yaw));camera.lookAt(target);camera.updateMatrixWorld();host.dataset.cameraYaw=String(yaw);host.dataset.cameraPitch=String(pitch);host.dataset.cameraZoom=String(zoom);
  }
  function fit(){
    const r=host.getBoundingClientRect(),w=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.55,Math.sqrt(620000/(w*h))));
    renderer.setSize(w,h,false);camera.aspect=w/h;
    const v=Math.tan(camera.fov*Math.PI/360);
    baseDistance=Math.max(6.26/(2*v),4.12/(camera.aspect*2*v));
    camera.updateProjectionMatrix();cameraPosition();requestRender();
  }
  function render(now:number){
    renderFrame=0;if(disposed||!visible||document.hidden)return;
    if(shakeStarted){
      // Bound the number of large GPU submissions during a shake, which is
      // a transient background gesture rather than continuous idle animation.
      if(now-lastShakeFrame<32){requestRender();return;}
      lastShakeFrame=now;
      const e=(now-shakeStarted)/1000;
      if(e<1.30&&allowMotion){
        const f=(1-e/1.30)**1.8;tree.rotation.z=Math.sin(e*24)*.074*f;tree.rotation.x=Math.cos(e*22)*.034*f;
        dust.visible=true;dustMaterial.opacity=.81*(1-e/1.30);
        dustOrigins.forEach((p,i)=>{
          const k=i*3,angle=i*2.399;dustPositions[k]=p.x+Math.cos(angle)*e*.20;
          dustPositions[k+1]=Math.max(.03,p.y-e*.30-e*e*.63);dustPositions[k+2]=p.z+Math.sin(angle)*e*.17;
        });dustGeometry.attributes.position.needsUpdate=true;
      }else{tree.rotation.set(0,0,0);shakeStarted=0;dust.visible=false;}
    }
    if(selection){marker.visible=true;const selectedOrnament=ornaments.get(selected);marker.position.copy(selectedOrnament?.group.position??anchors[selected].position);marker.quaternion.copy(camera.quaternion);}
    else marker.visible=false;
    scene.updateMatrixWorld(true);
    try{renderer.render(scene,camera);}catch{onFailure();dispose();return;}
    if(firstDraw){firstDraw=false;onReady();}
    // Only an explicit shake interpolates over frames; orbit/pan/zoom request
    // fresh frames on input. Idle and hidden trees incur no ongoing GPU work.
    if(shakeStarted)requestRender();
  }
  function requestRender(){if(!renderFrame&&!disposed&&visible&&!document.hidden)renderFrame=requestAnimationFrame(render);}
  function setSelection(id:number,message=""){
    selected=clamp(id,0,anchors.length-1);selection=true;report(message||`Ramo ${selected+1} selecionado.`);requestRender();
  }
  function remove(id:number){
    const o=ornaments.get(id);if(!o){report("Este ramo não tem enfeite.");return;}
    tree.remove(o.group);ornaments.delete(id);persist();report(`Enfeite retirado do ramo ${id+1}.`);requestRender();
  }
  function toggleLight(i:number){
    if(!lights[i])return;lights[i].on=!lights[i].on;selected=lights[i].anchor;selection=true;
    refreshLights();persist();report(lights[i].on?"Luz acesa.":"Luz apagada.");requestRender();
  }
  function nearestLight(id:number){let best=-1,d=Infinity;for(let i=0;i<lights.length;i++){const x=anchors[id].position.distanceToSquared(lights[i].position);if(x<d){best=i;d=x;}}return best;}
  function act(id:number){
    setSelection(id);
    if(tool==="orbit")return;
    if(tool==="remove"){remove(id);return;}
    if(tool==="light"){toggleLight(nearestLight(id));return;}
    if(isDecoration(tool)){if(ornaments.size>=48&&!ornaments.has(id)){report("Limite de 48 enfeites para preservar a fluidez.");return;}install(id,tool);persist();report(decorations[tool].label+` no ramo ${id+1}.`);requestRender();}
  }
  function setRay(x:number,y:number){
    const r=canvas.getBoundingClientRect();screen.set((x-r.left)/r.width*2-1,-((y-r.top)/r.height)*2+1);
    scene.updateMatrixWorld(true);camera.updateMatrixWorld();ray.setFromCamera(screen,camera);
  }
  function anchorAt(x:number,y:number){
    setRay(x,y);const hit=ray.intersectObject(anchorHit,false)[0];
    if(hit?.instanceId!==undefined)return hit.instanceId;
    // The physical sphere hit area is generous; include the closest visible
    // projected branch within a finger-sized radius as a secondary target.
    let id=-1,dist=.085,depth=Infinity;
    for(const a of anchors){
      project.copy(a.position);tree.localToWorld(project);project.project(camera);
      const d=Math.hypot(project.x-screen.x,project.y-screen.y);
      if(d<dist||(d<dist+.012&&project.z<depth)){dist=d;depth=project.z;id=a.id;}
    }
    return id;
  }
  function ornamentAt(x:number,y:number){
    setRay(x,y);const hit=ray.intersectObjects(Array.from(ornaments.values(),o=>o.group),true)[0];return Number.isInteger(hit?.object.userData.ornamentAnchor)?Number(hit.object.userData.ornamentAnchor):-1;
  }
  function lightAt(x:number,y:number){setRay(x,y);const hit=ray.intersectObject(bulbHits,false)[0];return hit?.instanceId??-1;}
  type Gesture={x:number;y:number;startX:number;startY:number;ornament:number;dragging:boolean;moved:boolean;target:number};
  const pointers=new Map<number,{x:number;y:number}>();let gesture:Gesture|null=null,pinchDistance=0,pinchCenter={x:0,y:0};
  const changeOrbit=(dx:number,dy:number)=>{yaw+=dx;pitch=clamp(pitch+dy,-.44,.70);cameraPosition();requestRender();};
  const changeZoom=(factor:number)=>{zoom=clamp(zoom*factor,.67,1.65);cameraPosition();requestRender();};
  const begin=(ev:PointerEvent)=>{
    if(ev.pointerType==="mouse"&&ev.button!==0)return;
    ev.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(ev.pointerId);pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
    if(pointers.size===2){
      if(gesture?.dragging&&gesture.ornament>=0){const old=ornaments.get(gesture.ornament);if(old)positionOrnament(old.group,old.anchor);}
      gesture=null;const [a,b]=Array.from(pointers.values());pinchDistance=Math.hypot(a.x-b.x,a.y-b.y);pinchCenter={x:(a.x+b.x)/2,y:(a.y+b.y)/2};return;
    }
    if(pointers.size>2)return;
    gesture={x:ev.clientX,y:ev.clientY,startX:ev.clientX,startY:ev.clientY,ornament:ornamentAt(ev.clientX,ev.clientY),dragging:false,moved:false,target:-1};
  };
  const move=(ev:PointerEvent)=>{
    if(!pointers.has(ev.pointerId))return;
    pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
    if(pointers.size>=2){
      const [a,b]=Array.from(pointers.values()),dist=Math.hypot(a.x-b.x,a.y-b.y),cx=(a.x+b.x)/2,cy=(a.y+b.y)/2;
      if(pinchDistance>5)changeZoom(pinchDistance/Math.max(5,dist));changeOrbit((pinchCenter.x-cx)*.006,(cy-pinchCenter.y)*.005);
      pinchDistance=dist;pinchCenter={x:cx,y:cy};return;
    }
    if(!gesture)return;const g=gesture,dx=ev.clientX-g.x,dy=ev.clientY-g.y;g.x=ev.clientX;g.y=ev.clientY;
    if(Math.hypot(g.x-g.startX,g.y-g.startY)>5)g.moved=true;
    if(!g.moved)return;
    if(g.ornament>=0&&tool!=="remove"&&tool!=="light"){
      const item=ornaments.get(g.ornament);if(!item)return;
      g.dragging=true;g.target=anchorAt(ev.clientX,ev.clientY);
      if(g.target>=0&&(!ornaments.has(g.target)||g.target===g.ornament)){positionOrnament(item.group,g.target);setSelection(g.target,"Mova o enfeite para um ramo livre.");}
      requestRender();return;
    }
    changeOrbit(-dx*.009,dy*.007);
  };
  const end=(ev:PointerEvent,cancelled=false)=>{
    if(!pointers.has(ev.pointerId))return;pointers.delete(ev.pointerId);
    if(canvas.hasPointerCapture(ev.pointerId))canvas.releasePointerCapture(ev.pointerId);
    if(pointers.size){gesture=null;return;}
    const g=gesture;gesture=null;pinchDistance=0;if(!g)return;
    if(g.dragging){
      const item=ornaments.get(g.ornament);if(!item)return;
      const to=g.target;
      if(!cancelled&&to>=0&&to!==item.anchor&&!ornaments.has(to)){
        ornaments.delete(item.anchor);item.anchor=to;item.group.traverse(o=>{o.userData.ornamentAnchor=to;});ornaments.set(to,item);positionOrnament(item.group,to);
        persist();setSelection(to,"Enfeite movido para outro ramo.");
      }else{positionOrnament(item.group,item.anchor);setSelection(item.anchor,cancelled?"Movimento cancelado.":"Enfeite mantido neste ramo.");}
      return;
    }
    if(cancelled||g.moved)return;
    if(tool==="light"){const bulb=lightAt(ev.clientX,ev.clientY);if(bulb>=0){toggleLight(bulb);return;}}
    if(tool==="remove"&&g.ornament>=0){setSelection(g.ornament);remove(g.ornament);return;}
    const id=g.ornament>=0?g.ornament:anchorAt(ev.clientX,ev.clientY);
    if(id>=0)act(id);else report("Toque em um ramo visível para colocar um enfeite.");
  };
  const up=(e:PointerEvent)=>end(e),cancel=(e:PointerEvent)=>end(e,true);
  const wheel=(e:WheelEvent)=>{e.preventDefault();changeZoom(Math.exp(e.deltaY*.0011));};
  canvas.addEventListener("pointerdown",begin);canvas.addEventListener("pointermove",move);canvas.addEventListener("pointerup",up);canvas.addEventListener("pointercancel",cancel);
  canvas.addEventListener("wheel",wheel,{passive:false});
  const resize=typeof ResizeObserver!=="undefined"?new ResizeObserver(fit):null;resize?.observe(host);
  const observer=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;if(!visible&&renderFrame){cancelAnimationFrame(renderFrame);renderFrame=0;}if(visible)requestRender();
  },{threshold:0}):null;observer?.observe(host);
  const visibility=()=>{if(document.hidden&&renderFrame){cancelAnimationFrame(renderFrame);renderFrame=0;}else if(!document.hidden)requestRender();};
  document.addEventListener("visibilitychange",visibility);
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)"),motionChanged=()=>{allowMotion=animated&&!motion.matches;if(!allowMotion){shakeStarted=0;tree.rotation.set(0,0,0);dust.visible=false;}requestRender();};
  motion.addEventListener("change",motionChanged);motionChanged();
  const lost=()=>{onFailure();dispose();};canvas.addEventListener("webglcontextlost",lost);
  function dispose(){
    if(disposed)return;disposed=true;if(renderFrame)cancelAnimationFrame(renderFrame);
    resize?.disconnect();observer?.disconnect();document.removeEventListener("visibilitychange",visibility);motion.removeEventListener("change",motionChanged);
    canvas.removeEventListener("pointerdown",begin);canvas.removeEventListener("pointermove",move);canvas.removeEventListener("pointerup",up);canvas.removeEventListener("pointercancel",cancel);canvas.removeEventListener("wheel",wheel);canvas.removeEventListener("webglcontextlost",lost);
    const geometries=new Set<Three.BufferGeometry>(),materials=new Set<Three.Material>();
    scene.traverse(o=>{const mesh=o as Three.Mesh;if(mesh.geometry)geometries.add(mesh.geometry);if(mesh.material){for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material])materials.add(m);}});
    // Stop input and rendering synchronously; release GPU resources on the
    // next task so closing a panel does not wait for the last GPU submission.
    window.setTimeout(()=>{
      for(const g of geometries)g.dispose();for(const m of materials)m.dispose();factory.dispose();textures.glow.dispose();textures.contact.dispose();renderer.dispose();
      // The panel's canvas is detached and its references are dropped. Do
      // not force a synchronous driver context-loss operation on a close. 
    },0);
  }
  fit();report(`Árvore com ${anchors.length} ramos interativos.`);host.dataset.needleCount=String(needleCount);requestRender();
  return {
    setTool:value=>{tool=value;selection=value!=="orbit";report(value==="orbit"?"Arraste para girar ou use dois dedos para ampliar.":value==="light"?"Toque numa luz para acender ou apagar.":value==="remove"?"Toque em um enfeite para retirar.":decorations[value].label+" selecionado. Escolha um ramo.");requestRender();},
    setMotion:value=>{animated=value;motionChanged();},zoom:changeZoom,orbit:changeOrbit,
    resetView:()=>{yaw=.56;pitch=.13;zoom=1;cameraPosition();requestRender();},
    cycle:step=>setSelection((selected+step+anchors.length)%anchors.length),apply:()=>act(selected),removeSelected:()=>remove(selected),
    toggleAll:()=>{const on=lights.some(l=>!l.on);lights.forEach(l=>l.on=on);refreshLights();persist();report(on?"Todas as luzes acesas.":"Todas as luzes apagadas.");requestRender();},
    shake:()=>{if(allowMotion){
      dustOrigins.length=0;for(let i=0;i<52;i++){const a=anchors[Math.floor(dustRandom()*anchors.length)].position.clone();dustOrigins.push(a);a.toArray(dustPositions,i*3);}
      dustGeometry.attributes.position.needsUpdate=true;shakeStarted=performance.now();requestRender();
    }onShake();report("Árvore balançada. A neve caiu dos ramos.");},dispose,
  };
  }catch(error){renderer.dispose();try{renderer.forceContextLoss();}catch{/* Context may already be lost. */}throw error;}
}

const fallbackAnchors=[{x:76,y:48},{x:55,y:75},{x:96,y:76},{x:43,y:108},{x:76,y:106},{x:112,y:110},{x:31,y:142},{x:65,y:139},{x:99,y:145},{x:123,y:156},{x:44,y:173},{x:93,y:176}];
function FallbackTree({tool,onShake}:{tool:Tool;onShake:()=>void}){
  const [placed,setPlaced]=useState<Record<number,Decoration>>({0:"gold",4:"ruby",8:"ice"}),[lights,setLights]=useState<Record<number,boolean>>({}),[message,setMessage]=useState("");
  function act(i:number){
    if(tool==="remove"){setPlaced(old=>{const next={...old};delete next[i];return next;});setMessage("Enfeite retirado.");}
    else if(tool==="light"){setLights(old=>({...old,[i]:old[i]===false}));setMessage(lights[i]===false?"Luz acesa.":"Luz apagada.");}
    else if(isDecoration(tool)){setPlaced(old=>({...old,[i]:tool}));setMessage(decorations[tool].label+" colocado.");}
    else setMessage(`Ramo ${i+1}.`);
  }
  return <div className={styles.fallback}>
    <p>Visualização leve: WebGL indisponível. Você ainda pode decorar a árvore.</p>
    <div className={styles.fallbackArt}>
      <svg viewBox="0 0 152 218" aria-hidden="true">
        <rect x="65" y="180" width="22" height="27" rx="4" fill="#775338"/>
        <path d="M76 12 50 65 61 64 33 102 46 101 17 143 32 142 6 177 35 185 75 191 117 185 146 177 120 141 134 142 106 101 120 102 91 64 102 65Z" fill="#286044" stroke="#67966a"/>
        <path d="M76 15 76 187M27 145 76 158 125 145M43 103 76 116 108 103M56 64 76 77 94 64" fill="none" stroke="#85a67a" strokeWidth="1.8"/>
        <path d="M76 3 80 12 90 12 82 18 84 28 76 22 68 28 70 18 62 12 72 12Z" fill="#ffd18c"/>
      </svg>
      {fallbackAnchors.map((a,i)=><button key={i} type="button" className={styles.fallbackAnchor} style={{left:(a.x/152*100)+"%",top:(a.y/218*100)+"%","--decor-color":placed[i]?decorations[placed[i]].color:"#dddb95"} as CSSProperties} aria-label={`Ramo ${i+1}`} aria-pressed={lights[i]!==false} onClick={()=>act(i)}>{placed[i]?(placed[i]==="star"?"★":"●"):(lights[i]===false?"·":"✦")}</button>)}
    </div>
    <button type="button" className={styles.action} onClick={onShake}>Balançar árvore</button>
    <span className={styles.status} role="status">{message}</span>
  </div>;
}
export function ChristmasTree({animated=true,onShake,className=""}:ChristmasTreeProps){
  const canvas=useRef<HTMLCanvasElement>(null),host=useRef<HTMLDivElement>(null),engine=useRef<TreeEngine|null>(null);
  const shakeRef=useRef(onShake);shakeRef.current=onShake;
  const [tool,setTool]=useState<Tool>("orbit"),[expanded,setExpanded]=useState(false),[phase,setPhase]=useState<"loading"|"ready"|"fallback">("loading");
  const [status,setStatus]=useState<TreeStatus>({ornaments:0,lit:0,totalLights:0,anchor:0,slots:0,message:"Preparando a árvore 3D…"});
  useEffect(()=>{
    let live=true;
    void import("three").then(T=>{
      if(!live||!canvas.current||!host.current)return;
      try{
        engine.current=makeTreeEngine(T,canvas.current,host.current,animated,s=>{if(live)setStatus(s);},()=>shakeRef.current?.(),()=>{if(live)setPhase("fallback");},()=>{if(live)setPhase("ready");});
      }catch{if(live)setPhase("fallback");}
    }).catch(()=>{if(live)setPhase("fallback");});
    return()=>{live=false;engine.current?.dispose();engine.current=null;};
    // The renderer and geometries are created once per panel mount. The
    // preference/selected tool update via the engine's small imperative API.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  useEffect(()=>engine.current?.setMotion(animated),[animated,phase]);
  useEffect(()=>engine.current?.setTool(tool),[tool,phase]);
  function keyboard(e:KeyboardEvent<HTMLCanvasElement>){
    const api=engine.current;if(!api)return;
    switch(e.key){
      case "ArrowLeft":api.orbit(.18,0);break;
      case "ArrowRight":api.orbit(-.18,0);break;
      case "ArrowUp":api.orbit(0,-.12);break;
      case "ArrowDown":api.orbit(0,.12);break;
      case "+":case "=":api.zoom(.87);break;
      case "-":api.zoom(1.14);break;
      case "Home":api.resetView();break;
      case "n":case "N":api.cycle(1);break;
      case "p":case "P":api.cycle(-1);break;
      case "Enter":case " ":api.apply();break;
      case "Delete":api.removeSelected();break;
      default:return;
    }
    e.preventDefault();e.stopPropagation();
  }
  return <section className={`${styles.treeWidget} ${expanded?styles.expanded:""} ${className}`} data-christmas-tree={phase} aria-label="Árvore de Natal interativa">
    <div className={styles.toolbar} role="group" aria-label="Ferramentas para decorar a árvore">
      {tools.map(t=><button key={t.id} type="button" title={t.label} aria-label={t.label} aria-pressed={tool===t.id} className={styles.tool} style={{"--decor-color":isDecoration(t.id)?decorations[t.id].color:"#dec08e"} as CSSProperties} onClick={()=>setTool(t.id)}><t.Icon size={18} aria-hidden="true" fill={t.id==="ruby"||t.id==="gold"||t.id==="ice"||t.id==="star"?"currentColor":"none"} strokeWidth={1.65}/></button>)}
    </div>
    {phase==="fallback"?<FallbackTree tool={tool} onShake={()=>shakeRef.current?.()}/>:<>
      <div ref={host} className={styles.stage} data-tree-stage>
        <canvas ref={canvas} tabIndex={0} onKeyDown={keyboard} aria-label="Árvore 3D: arraste para girar, pinça para ampliar; setas giram, mais e menos ajustam zoom, N e P escolhem o ramo, Enter aplica" aria-describedby="rf-christmas-tree-help"/>
        {phase==="loading"&&<div className={styles.loading} role="status"><i aria-hidden="true"/>Carregando árvore 3D…</div>}
        <span className={styles.badge} aria-hidden="true">3D</span>
        {phase==="ready"&&<div className={styles.viewTools} role="group" aria-label="Câmera da árvore">
          <button type="button" aria-label="Ampliar árvore" title="Ampliar" onClick={()=>engine.current?.zoom(.84)}>+</button>
          <button type="button" aria-label="Diminuir árvore" title="Diminuir" onClick={()=>engine.current?.zoom(1.18)}>−</button>
          <button type="button" aria-label="Restaurar câmera da árvore" title="Restaurar câmera" onClick={()=>engine.current?.resetView()}>⌂</button>
          <button type="button" aria-label={expanded?"Recolher visualização":"Expandir visualização"} title={expanded?"Recolher visualização":"Expandir visualização"} aria-pressed={expanded}
            onClick={()=>setExpanded(v=>!v)}>{expanded?<Minimize2 size={15} aria-hidden="true"/>:<Maximize2 size={15} aria-hidden="true"/>}</button>
        </div>}
      </div>
      <p id="rf-christmas-tree-help" className={styles.help}>Arraste o cenário para girar. Toque num ramo para decorar, arraste o enfeite para mover. Use dois dedos para ampliar.</p>
      <div className={styles.actions}>
        <button type="button" className={styles.action} disabled={phase!=="ready"} onClick={()=>engine.current?.shake()}>Balançar árvore</button>
        <button type="button" className={styles.action} disabled={phase!=="ready"} onClick={()=>engine.current?.toggleAll()}>{status.lit===status.totalLights?"Apagar luzes":"Acender luzes"}</button>
      </div>
      <div className={styles.branchControls} role="group" aria-label="Selecionar ramo sem usar o ponteiro">
        <button type="button" disabled={phase!=="ready"} aria-label="Ramo anterior" onClick={()=>engine.current?.cycle(-1)}>‹</button>
        <span>Ramo {status.anchor+1}/{status.slots||"—"}</span>
        <button type="button" disabled={phase!=="ready"} aria-label="Próximo ramo" onClick={()=>engine.current?.cycle(1)}>›</button>
        <button type="button" className={styles.action} disabled={phase!=="ready"} onClick={()=>engine.current?.apply()}>Aplicar</button>
      </div>
      <p className={styles.counts} data-tree-counts>{status.ornaments} enfeites · {status.lit}/{status.totalLights} luzes</p>
      <span className={styles.status} role="status">{status.message}</span>
    </>}
  </section>;
}
