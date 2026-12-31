import {
  type WaveRenderer,makeParticles,newFront,particleAt,rimLumps,waveFront,type DotBuffer,type Spot,
} from "distortion-waves";
import {
  NEW_YEAR_DISTORTION_DURATION_MS,newYearDistortionGeometry,newYearDistortionSource,newYearDistortionStyle,themeWaveAccent,
} from "./new-year-distortion";
import {createExactCenterWaveRenderer} from "./new-year-distortion-center-shader";

export type NewYearWaveStart={now:number;x:number;y:number;light:boolean};
export type NewYearWaveBackend="pending"|"gpu"|"unavailable";
function motionAllowed(){
  return typeof document!=="undefined"&&!document.hidden&&
    !(typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
function currentThemeAccent(){
  try{return themeWaveAccent(getComputedStyle(document.documentElement).getPropertyValue("--rf-theme-accent"));}
  catch{return themeWaveAccent();}
}
function ground(light:boolean,provided?:string){
  if(provided)return provided;
  const missing=light?"#f6efe6":"#0c0a09";
  try{const c=getComputedStyle(document.body);return c.getPropertyValue("--rf-theme-bg").trim()||c.backgroundColor||missing;}catch{return missing;}
}

/** A final premultiplied destination-out pass in the official wave's own
 * WebGL framebuffer. The existing 2D content mask is uploaded only on a
 * mask revision, not on every animation frame. This does not sample the
 * rendered frame, call readPixels, or copy WebGL into another canvas. */
function createMaskPass(gl:WebGL2RenderingContext){
  const vertex=`#version 300 es
out vec2 uv;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=vec2(p.x,1.0-p.y);
  gl_Position=vec4(p*2.0-1.0,0.0,1.0);
}`;
  const fragment=`#version 300 es
precision mediump float;
in vec2 uv;
uniform sampler2D maskImage;
out vec4 color;
void main(){color=vec4(0.0,0.0,0.0,texture(maskImage,uv).a);}`;
  const compile=(type:number,source:string)=>{
    const shader=gl.createShader(type);if(!shader)throw Error("No mask shader");
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){gl.deleteShader(shader);throw Error("Mask shader unavailable");}
    return shader;
  };
  let vs:WebGLShader|null=null,fs:WebGLShader|null=null,program:WebGLProgram|null=null,texture:WebGLTexture|null=null;
  try{
    vs=compile(gl.VERTEX_SHADER,vertex);fs=compile(gl.FRAGMENT_SHADER,fragment);
    program=gl.createProgram();if(!program)throw Error("No mask program");
    gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error("Mask link unavailable");
    texture=gl.createTexture();if(!texture)throw Error("No mask texture");
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.useProgram(program);gl.uniform1i(gl.getUniformLocation(program,"maskImage"),0);
  }catch(error){
    if(program)gl.deleteProgram(program);if(texture)gl.deleteTexture(texture);throw error;
  }finally{if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);}
  let previous:HTMLCanvasElement|null=null,seen=-1,width=0,height=0;
  return {
    draw(mask:HTMLCanvasElement,revision:number,w:number,h:number){
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);
      gl.useProgram(program);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
      if(previous!==mask||seen!==revision||width!==mask.width||height!==mask.height){
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,0);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,0);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mask);
        previous=mask;seen=revision;width=mask.width;height=mask.height;
      }
      gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ZERO,gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);
    },
    dispose(){gl.deleteTexture(texture);gl.deleteProgram(program);previous=null;},
  };
}

/**
 * Direct compositor for the MIT center wave. The caller places `output`
 * between its atmospheric sky and live fireworks, with pointer-events:none.
 * The original renderer, shader, timeline, palette and particles are intact;
 * only its presentation is changed. The browser composites the WebGL canvas
 * directly, without a WebGL→2D readback or DOM screenshot.
 *
 * draw() returns true ONLY while the WebGL output is visible. There is no
 * simplified alternative or hardware-specific downgrade.
 */
export function createNewYearDomDistortion(output:HTMLCanvasElement){
  const style=newYearDistortionStyle(),parts=makeParticles(style),front=newFront(),spot:Spot={x:0,y:0,a:0};
  const dots:DotBuffer={data:new Float32Array(parts.length*3),count:0};
  const frame={floor:0,gain:1,same:true,round:true};
  let backend:NewYearWaveBackend="pending",gpu:WaveRenderer|null=null,maskPass:ReturnType<typeof createMaskPass>|null=null;
  let start:NewYearWaveStart|null=null,anchor:{x:number;y:number}|null=null,disposed=false;
  let mask:HTMLCanvasElement|null=null,maskRevision=0,releaseTimer=0,visible=false,maxTexture=4096;
  let texture:HTMLCanvasElement|null=null,textureCtx:CanvasRenderingContext2D|null=null,lastGround="",lastW=0,lastH=0,lastCssW=0,lastCssH=0,dirty=true;
  output.style.visibility="hidden";output.style.pointerEvents="none";output.setAttribute("aria-hidden","true");
  function cancelRelease(){if(releaseTimer){window.clearTimeout(releaseTimer);releaseTimer=0;}}
  function release(){
    cancelRelease();
    try{maskPass?.dispose();}catch{/* already lost */}
    try{gpu?.dispose();}catch{/* already lost */}
    maskPass=null;gpu=null;texture=null;textureCtx=null;dirty=true;lastW=lastH=lastCssW=lastCssH=0;
    // Do not call loseContext on a DOM-owned canvas. Besides preventing
    // reuse under React strict mode, forced loss can synchronously drain
    // a slow renderer. Its owner releases the canvas when unmounted.
  }
  function scheduleRelease(){
    cancelRelease();
    if(gpu||maskPass)releaseTimer=window.setTimeout(release,850);
  }
  function hide(){if(visible){visible=false;output.style.visibility="hidden";}}
  function show(){if(!visible){visible=true;output.style.visibility="visible";}}
  function ensure(){
    if(disposed||backend==="unavailable")return false;
    cancelRelease();
    if(gpu&&texture&&textureCtx&&!gpu.lost)return true;
    if(gpu?.lost){backend="unavailable";scheduleRelease();return false;}
    try{
      // Every renderer supporting WebGL2 uses the same official programs.
      const gl=output.getContext("webgl2",{antialias:false,premultipliedAlpha:true,alpha:true,depth:false,stencil:false,preserveDrawingBuffer:false});
      if(!gl){backend="unavailable";return false;}
      gpu=createExactCenterWaveRenderer(output,gl,style,frame,newYearDistortionSource(0,0,1,1,1));if(!gpu.ok){backend="unavailable";release();return false;}
      maskPass=createMaskPass(gl);maxTexture=gpu.maxTextureSize||4096;
      texture=document.createElement("canvas");textureCtx=texture.getContext("2d",{alpha:false});
      if(!textureCtx){backend="unavailable";release();return false;}
      backend="gpu";return true;
    }catch{backend="unavailable";scheduleRelease();return false;}
  }
  function geometry(ctx:CanvasRenderingContext2D,w:number,h:number){
    const dpr=Math.min(ctx.canvas.width/Math.max(1,w),ctx.canvas.height/Math.max(1,h));
    const g=newYearDistortionGeometry(w,h,dpr,maxTexture);
    if(lastW!==g.pixelWidth||lastH!==g.pixelHeight){
      output.width=texture!.width=g.pixelWidth;output.height=texture!.height=g.pixelHeight;
      lastW=g.pixelWidth;lastH=g.pixelHeight;dirty=true;
    }
    if(w!==lastCssW||h!==lastCssH){lastCssW=w;lastCssH=h;dirty=true;}
    return g;
  }
  function upload(ctx:CanvasRenderingContext2D,g:ReturnType<typeof geometry>,light:boolean,bg:string){
    const tc=textureCtx!,image=texture!;
    tc.fillStyle=light?"#f6efe6":"#0c0a09";tc.fillRect(0,0,image.width,image.height);
    tc.fillStyle=bg;tc.fillRect(0,0,image.width,image.height);
    tc.drawImage(ctx.canvas,0,0,ctx.canvas.width,ctx.canvas.height,0,0,image.width,image.height);
    gpu!.setScreen(image,g.width,g.height,style.blur,"content");lastGround=bg;dirty=false;
  }
  function setFront(progress:number,source:ReturnType<typeof newYearDistortionSource>,g:ReturnType<typeof geometry>){
    waveFront(progress,source,g.width,g.height,style,null,front);let n=0;
    for(const part of parts){
      particleAt(part,front,source,style,spot);if(spot.a<=.002)continue;
      dots.data[n*3]=spot.x;dots.data[n*3+1]=spot.y;dots.data[n*3+2]=Math.floor(part.size*10)+Math.min(.999,spot.a);n++;
    }
    dots.count=n;
  }
  function prepare(ctx:CanvasRenderingContext2D,w:number,h:number,light:boolean,groundColor?:string){
    if(start||!motionAllowed()||w<=0||h<=0)return false;
    style.palette=newYearDistortionStyle(currentThemeAccent()).palette;
    if(!ensure())return backend==="unavailable";
    try{
      const g=geometry(ctx,w,h);upload(ctx,g,light,ground(light,groundColor));
      setFront(.23,newYearDistortionSource(w*.5,h*.5,w,h,g.scale),g);
      gpu!.prime(front,style,rimLumps(front.time,g.width,g.height,0,style.rimPulse),dots,frame);
      // Warm the mask program without submitting a full viewport pass.
      // The official prime warmed shader remains invisible.
      const gl=output.getContext("webgl2");
      if(gl&&mask){
        gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,1,1);
        try{maskPass!.draw(mask,maskRevision,output.width,output.height);}
        finally{gl.disable(gl.SCISSOR_TEST);}
        gpu!.clear();
      }
      return true;
    }catch{backend="unavailable";hide();scheduleRelease();return true;}
  }
  function begin(value:NewYearWaveStart){
    if(disposed||!motionAllowed())return false;
    // A visitor may have switched themes since the prewarm.
    style.palette=newYearDistortionStyle(currentThemeAccent()).palette;
    cancelRelease();start={...value};anchor=null;dirty=true;
    return true;
  }
  function stop(){
    start=null;anchor=null;hide();scheduleRelease();
  }
  function draw(ctx:CanvasRenderingContext2D,w:number,h:number,now:number,light:boolean,groundColor?:string){
    if(!start)return false;
    if(!motionAllowed()||now-start.now>=NEW_YEAR_DISTORTION_DURATION_MS){stop();return false;}
    if(w<=0||h<=0||now<start.now)return false;
    if(!anchor)anchor={x:clamp(start.x/w,0,1),y:clamp(start.y/h,0,1)};
    if(ensure()){
      try{
        const g=geometry(ctx,w,h),source=newYearDistortionSource(anchor.x*w,anchor.y*h,w,h,g.scale);
        setFront(clamp((now-start.now)/NEW_YEAR_DISTORTION_DURATION_MS,0,1),source,g);
        if(start.light!==light){start.light=light;dirty=true;}
        const bg=groundColor??(dirty?ground(light):lastGround);
        if(dirty||!gpu!.has("content")||lastGround!==bg)upload(ctx,g,light,bg);
        gpu!.setSize(g.width,g.height);
        gpu!.render(front,style,rimLumps(front.time,g.width,g.height,0,style.rimPulse),dots,frame);
        if(mask)maskPass!.draw(mask,maskRevision,output.width,output.height);
        show();return true;
      }catch{backend="unavailable";hide();scheduleRelease();}
    }
    hide();return false;
  }
  return {
    start:begin,prepare,draw,stop,
    setMask(value:HTMLCanvasElement|null,revision:number){mask=value;maskRevision=revision;},
    dispose(){disposed=true;stop();mask=null;},
    get backend(){return backend;},
    get active(){return start!==null;},
  };
}
