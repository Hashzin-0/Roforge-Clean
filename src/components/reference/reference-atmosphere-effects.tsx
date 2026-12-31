"use client";
import {useEffect,useRef} from "react";
import {lavaFragment} from "./lava-shader";

export function ReferenceAtmosphereEffects({variant}:{variant:"home"|"catalog"}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current,host=canvas?.parentElement;if(!canvas||!host)return;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible=true,frame=0;
  const ratio=Math.min(devicePixelRatio||1,variant==="home"?1.25:1.5);
  let x=.7,y=.45,tx=x,ty=y,clickTime=-9,cx=0,cy=0;
  const started=performance.now();
  const resize=()=>{canvas.width=Math.max(1,Math.round(canvas.clientWidth*ratio));canvas.height=Math.max(1,Math.round(canvas.clientHeight*ratio));};
  resize();
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  const point=(e:PointerEvent)=>{
   const b=canvas.getBoundingClientRect();tx=(e.clientX-b.left)/b.width;ty=1-(e.clientY-b.top)/b.height;
  };
  const particles:Array<{x:number;y:number;r:number;v:number;s:number;vx:number;vy:number;l:number}>=[];
  const add=(px:number,py:number,burst=false)=>particles.push({x:px,y:py,r:(1+Math.random()*2.6)*ratio,v:(.3+Math.random()*.9)*ratio,s:Math.random()*9,vx:burst?(Math.random()-.5)*7*ratio:0,vy:burst?-(2+Math.random()*5)*ratio:0,l:1});
  if(variant==="catalog")for(let i=0;i<80;i++)add(Math.random()*canvas.width,Math.random()*canvas.height);
  const down=(e:PointerEvent)=>{
   point(e);clickTime=(performance.now()-started)/1000;
   const w=canvas.width,h=canvas.height;cx=(tx*w-.5*w)/h;cy=(ty*h-.5*h)/h;
   if(variant==="catalog"){const b=canvas.getBoundingClientRect();for(let i=0;i<36&&particles.length<180;i++)add((e.clientX-b.left)*ratio,(e.clientY-b.top)*ratio,true);}
  };
  const leave=()=>{if(variant==="catalog"){tx=-10;ty=-10;}};
  host.addEventListener("pointermove",point);host.addEventListener("pointerdown",down);host.addEventListener("pointerleave",leave);
  let gl:WebGLRenderingContext|null=null,program:WebGLProgram|null=null,buffer:WebGLBuffer|null=null;
  const shaders:WebGLShader[]=[];
  if(variant==="home"){
   try{
    gl=canvas.getContext("webgl",{antialias:false,alpha:false});
    if(gl){
     const compile=(type:number,source:string)=>{
      const shader=gl!.createShader(type);if(!shader)return null;
      shaders.push(shader);gl!.shaderSource(shader,source);gl!.compileShader(shader);
      return gl!.getShaderParameter(shader,gl!.COMPILE_STATUS)?shader:null;
     };
     const vs=compile(gl.VERTEX_SHADER,"attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}");
     const fs=compile(gl.FRAGMENT_SHADER,lavaFragment);
     program=gl.createProgram();
     if(vs&&fs&&program){
      gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))program=null;
     }else program=null;
     if(program){
      gl.useProgram(program);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
      const a=gl.getAttribLocation(program,"a");gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
     }
    }
   }catch{/* CSS supplies the fallback background. */}
   if(!program)canvas.style.opacity="0";
  }
  const ctx=variant==="catalog"?canvas.getContext("2d"):null;
  const uniforms=gl&&program?Object.fromEntries(["t","m","r","ck","cp"].map(n=>[n,gl!.getUniformLocation(program!,n)])):null;
  const draw=()=>{
   if(!visible||document.hidden)return;
   const t=(performance.now()-started)/1000;
   x+=(tx-x)*.07;y+=(ty-y)*.07;
   const w=canvas.width,h=canvas.height;
   if(gl&&program&&uniforms){
    gl.viewport(0,0,w,h);gl.useProgram(program);
    gl.uniform1f(uniforms.t,t);gl.uniform2f(uniforms.m,x,y);gl.uniform2f(uniforms.r,w,h);
    gl.uniform1f(uniforms.ck,clickTime);gl.uniform2f(uniforms.cp,cx,cy);gl.drawArrays(gl.TRIANGLES,0,6);
   }
   if(ctx){
    ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation="lighter";
    const mx=x*w,my=(1-y)*h;
    for(let i=particles.length-1;i>=0;i--){
     const p=particles[i];p.y-=p.v-p.vy*.2;p.x+=Math.sin(p.y*.01+p.s)*.4*ratio+p.vx;p.vx*=.97;p.vy*=.97;
     const dx=mx-p.x,dy=my-p.y,d=Math.hypot(dx,dy);
     if(d<200*ratio&&d>1){const f=(200*ratio-d)/(200*ratio);p.x+=dx/d*f*3*ratio;p.y+=dy/d*f*3*ratio;}
     if(p.y<-20){if(particles.length>90){particles.splice(i,1);continue;}p.y=h+20;p.x=Math.random()*w;}
     ctx.beginPath();ctx.fillStyle="rgba(255,"+Math.min(240,120+Math.max(0,(h-p.y)/h*140|0))+",40,"+(.25+.55*Math.min(1,p.y/h+.2))+")";
     ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
    }
   }
  };
  const loop=()=>{if(!visible||document.hidden){frame=0;return;}draw();if(!reduced)frame=requestAnimationFrame(loop);};
  const visibility=new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible&&!frame)loop();else if(!visible){cancelAnimationFrame(frame);frame=0;}});
  visibility.observe(host);
  const doc=()=>{cancelAnimationFrame(frame);frame=0;if(!document.hidden&&visible)loop();};
  document.addEventListener("visibilitychange",doc);loop();
  // The home intro only masks this existing renderer; it never creates a second GL context.
  if(variant==="home")canvas.dataset.atmosphereReady=gl&&program?"webgl":"fallback";
  return()=>{
   cancelAnimationFrame(frame);observer.disconnect();visibility.disconnect();document.removeEventListener("visibilitychange",doc);
   host.removeEventListener("pointermove",point);host.removeEventListener("pointerdown",down);host.removeEventListener("pointerleave",leave);
   if(gl){
    if(buffer)gl.deleteBuffer(buffer);
    if(program)gl.deleteProgram(program);
    shaders.forEach(s=>gl!.deleteShader(s));
    // React may replay setup without removing the canvas. Release the context
    // only on actual removal so that development remounts can reuse it.
    const lose=gl.getExtension("WEBGL_lose_context");
    if(lose)queueMicrotask(()=>{if(!canvas.isConnected)lose.loseContext();});
   }
  };
 },[variant]);
 return <canvas ref={ref} id={variant==="home"?"gl":"fx"} aria-hidden="true"/>;
}
