"use client";
import {useEffect,useRef,useState,type ReactNode} from "react";
import * as THREE from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {RoomEnvironment} from "three/examples/jsm/environments/RoomEnvironment.js";
import {localClockFace} from "@/lib/header-clock";
import {clockPartGroup,finaleHandAngle,finalePartScale,FINALE_SPIN} from "@/lib/new-year-finale";
import styles from "./mechanical-clock.module.css";

let asset:Promise<THREE.Group>|undefined;
function loadClock(){
 if(!asset){
  asset=new GLTFLoader().loadAsync("/models/roforge-mechanical-clock.glb").then(g=>g.scene)
   .catch(error=>{asset=undefined;throw error;});
 }
 return asset;
}
/** Parse once before the finale; no WebGL context is allocated by preloading. */
export function preloadMechanicalClock(){return loadClock().then(()=>true).catch(()=>false);}
export function MechanicalClockRenderer({now,finaleTarget,fallback}:{now:()=>number;finaleTarget?:number;fallback:ReactNode}){
 const host=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const latest=useRef({now,finaleTarget});latest.current={now,finaleTarget};
 const [ready,setReady]=useState(false),[failed,setFailed]=useState(false);
 useEffect(()=>{
  const el=host.current,c=canvas.current;if(!el||!c)return;
  let renderer:THREE.WebGLRenderer|undefined,pmrem:THREE.PMREMGenerator|undefined,environment:THREE.WebGLRenderTarget|undefined;
  let dead=false,raf=0,model:THREE.Group|undefined,dirty=true,lastSecond=-1,lastDraw=-Infinity;
  const parts:Array<{node:THREE.Object3D;scale:THREE.Vector3;rotation:THREE.Euler;group:ReturnType<typeof clockPartGroup>;index:number}>=[];
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1.4,1.4,1.4,-1.4,.1,30);
  camera.position.set(0,0,5);camera.lookAt(0,0,0);
  try{
   renderer=new THREE.WebGLRenderer({canvas:c,alpha:true,antialias:true,powerPreference:"low-power"});
   renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
   renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
   const hemi=new THREE.HemisphereLight(0xf6e7d1,0x33445e,2.0);scene.add(hemi);
   for(const [color,power,x,y,z] of [[0xffdb9d,3.2,-3,4,5],[0xa8d7ff,2,4,1,3],[0xffa45c,1.5,-1,-3,3]]){
    const l=new THREE.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);
   }
   // A small procedural studio environment supplies real metal reflections.
   try{
    pmrem=new THREE.PMREMGenerator(renderer);
    const room=new RoomEnvironment();environment=pmrem.fromScene(room,.04);room.dispose();
    scene.environment=environment.texture;scene.environmentIntensity=1.15;
   }catch{/* Directional lighting still works on older GPUs. */}
  }catch{setFailed(true);return;}
  const resize=()=>{
   if(!renderer)return;
   const r=el.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height),aspect=w/h;
   const span=1.34;
   camera.left=-span*Math.max(1,aspect);camera.right=span*Math.max(1,aspect);
   camera.top=span/Math.min(1,aspect);camera.bottom=-span/Math.min(1,aspect);
   camera.updateProjectionMatrix();renderer.setSize(w,h,false);dirty=true;
  };
  const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(resize):undefined;observer?.observe(el);resize();
  const lost=(e:Event)=>{e.preventDefault();if(!dead)setFailed(true);};
  c.addEventListener("webglcontextlost",lost);
  void loadClock().then(source=>{
   if(dead)return;
   model=source.clone(true);scene.add(model);
   const counts=new Map<string,number>();
   model.traverse(node=>{
    if(!(node instanceof THREE.Mesh))return;
    const group=clockPartGroup(node.name),index=counts.get(group)??0;counts.set(group,index+1);
    parts.push({node,scale:node.scale.clone(),rotation:node.rotation.clone(),group,index});
   });
   dirty=true;setReady(true);
  }).catch(()=>{if(!dead)setFailed(true);});
  const tick=(ts:number)=>{
   if(dead)return;
   raf=requestAnimationFrame(tick);
   if(!model||!renderer||document.hidden)return;
   const p=latest.current,nowMs=p.now(),sec=Math.floor(nowMs/1000),elapsed=p.finaleTarget===undefined?undefined:nowMs-p.finaleTarget;
   if(!dirty&&(elapsed===undefined?sec===lastSecond:ts-lastDraw<32))return;
   lastSecond=sec;lastDraw=ts;dirty=false;
   const face=localClockFace(nowMs);
   const spinFace=elapsed!==undefined&&elapsed>=FINALE_SPIN?localClockFace(p.finaleTarget!+FINALE_SPIN):face;
   for(const part of parts){
    const {node,group,index}=part;
    const scale=elapsed===undefined?1:finalePartScale(group,elapsed,index);
    node.scale.copy(part.scale).multiplyScalar(Math.max(.00001,scale));node.visible=scale>.0001;
    if(group==="hands"){
     const key=node.name==="hand_hour"?"hour":node.name==="hand_minute"?"minute":"second";
     const initial=spinFace.angles[key]*Math.PI/180;
     const angle=elapsed===undefined?initial:finaleHandAngle(initial,elapsed);
     node.rotation.copy(part.rotation);node.rotation.z=-angle;
    }else if(/^gear_\d+$/.test(node.name)){
     node.rotation.copy(part.rotation);node.rotation.z+=(sec%3600)*(.012+(index%3)*.006)*(index%2?-1:1);
    }
   }
   renderer.render(scene,camera);
  };
  raf=requestAnimationFrame(tick);
  return ()=>{
   dead=true;cancelAnimationFrame(raf);observer?.disconnect();c.removeEventListener("webglcontextlost",lost);
   environment?.dispose();pmrem?.dispose();renderer?.dispose();scene.clear();
  };
 },[]);
 return <div ref={host} className={styles.fallback}>
  {(!ready||failed)&&fallback}
  {!failed&&<canvas ref={canvas} className={styles.canvas} aria-hidden="true" style={{visibility:ready?"visible":"hidden"}}/>}
 </div>;
}
