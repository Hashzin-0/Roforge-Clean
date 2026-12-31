/**
 * Distortion Waves 0.1.0, center-only exact specialization.
 * https://github.com/Jakubantalik/Libraries.dev/tree/main/packages/distortion-waves
 *
 * MIT License
 *
 * Copyright (c) 2026 Jakub Antalik
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import { WaveRenderer,type WaveStyle,type FrameOptions,type Rect } from "distortion-waves";

// Guard the precise upstream source, not the name of a minified variable.
// Unknown package revisions keep using their own unmodified official shader.
const SOURCE_LENGTH=12344,SOURCE_FNV=0x0f882473;
function fnv1a(text:string){
  let h=0x811c9dc5;
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),0x01000193);
  return h>>>0;
}
export function supportsExactCenterShader(style:WaveStyle,frame:FrameOptions,source:Pick<Rect,"w"|"h">){
  // The only caller uses the square 18pt New Year clock source. Official
  // waveFront(center) provides spine=0, squash=1, tilt=0 and ring=true
  // (uF[2], uF[4], uF[14], uF[15]) for every phase, independent of origin.
  return source.w>0&&source.w===source.h&&style.type==="center"&&
    style.cornerRadius===0&&style.aberration===0&&frame.same===true&&
    frame.round===true&&frame.floor===0;
}
/**
 * Specialize only constants proven by official waveFront("center") and our
 * unchanged same-screen viewport settings. The compiler eliminates inactive
 * branches; all actual lens, blur, swell, rim, color and particle math stays.
 * When lens/gravity/band are zero, an interior pixel outside the active rim
 * was already exactly premultiplied transparent — skip its redundant math.
 */
export function specializeNewYearCenterShader(source:string){
  if(source.length!==SOURCE_LENGTH||fnv1a(source)!==SOURCE_FNV)return source;
  let next=source;
  const constants:Record<string,string>={
    "uniform int uSame;":"const int uSame=1;",
    "uniform int uRound;":"const int uRound=1;",
    "uniform float uFloor;":"const float uFloor=0.0;",
    "uniform float uAberration;":"const float uAberration=0.0;",
    "uniform float uCorner;":"const float uCorner=0.0;",
  };
  if(!Object.keys(constants).every(x=>next.includes(x)))return source;
  for(const [from,to] of Object.entries(constants))next=next.replace(from,to);
  for(const [index,value] of [[2,"0.0"],[4,"1.0"],[14,"0.0"],[15,"1.0"]] as const)
    next=next.replaceAll(`uF[${index}]`,value);
  const field="  Field w = fieldAt(p);";
  if(!next.includes(field))return source;
  return next.replace(field,`  // With no lens, gravity or band, and no reached viewport rim,
  // the original same-screen/floor=0 path is exactly premultiplied zero.
  if (uF[6] == 0.0 && uF[10] == 0.0 && uF[11] <= 0.0) {
    vec2 lateC = p - uSize * 0.5;
    float lateInset = max(-edgeSDF(lateC, uSize * 0.5, uCorner), 0.0);
    bool lateNear = uF[13] > 0.0 && lateInset < max(uRimWidth * 2.2 * (1.0 + 1.9 * uUneven), uHairW * 0.5 + 0.75);
    if (!lateNear) { outColor = vec4(0.0); return; }
  }
${field}`);
}

/**
 * Keep the upstream renderer, programs, buffers, textures and animation API.
 * The source hook is synchronous and restricted to this private context's
 * constructor; no global prototype or third-party module is patched. If
 * the browser cannot install the hook or compile the specialization, use
 * its own official shader (the same full effect, never a reduced variant).
 */
export function createExactCenterWaveRenderer(
  canvas:HTMLCanvasElement,gl:WebGL2RenderingContext,style:WaveStyle,frame:FrameOptions,
  source:Pick<Rect,"w"|"h">,build:()=>WaveRenderer=()=>new WaveRenderer(canvas,{alpha:true}),
){
  if(!supportsExactCenterShader(style,frame,source))return build();
  let changed=false,failed=false;
  const shaders:WebGLShader[]=[],programs:WebGLProgram[]=[],buffers:WebGLBuffer[]=[];
  const sourceMethod=gl.shaderSource,createShader=gl.createShader,createProgram=gl.createProgram,createBuffer=gl.createBuffer;
  const saved:{key:"shaderSource"|"createShader"|"createProgram"|"createBuffer";descriptor:PropertyDescriptor|undefined}[]=[];
  function install(key:typeof saved[number]["key"],value:(...args:never[])=>unknown){
    const descriptor=Object.getOwnPropertyDescriptor(gl,key);
    Object.defineProperty(gl,key,{configurable:true,writable:true,value});
    saved.push({key,descriptor});
  }
  function restore(){
    for(const {key,descriptor} of saved.reverse()){
      if(descriptor)Object.defineProperty(gl,key,descriptor);
      else Reflect.deleteProperty(gl,key);
    }
  }
  function freePartial(){
    // If the constructor throws, no WaveRenderer instance exists to dispose.
    // Free its compilation allocations before retrying untouched GLSL.
    for(const buffer of buffers)gl.deleteBuffer(buffer);
    for(const program of programs)gl.deleteProgram(program);
    for(const shader of shaders)gl.deleteShader(shader);
  }
  try{
    install("shaderSource",(shader:WebGLShader,code:string)=>{
      const candidate=specializeNewYearCenterShader(code);changed||=candidate!==code;
      sourceMethod.call(gl,shader,candidate);
    });
    install("createShader",(kind:number)=>{const value=createShader.call(gl,kind);if(value)shaders.push(value);return value;});
    install("createProgram",()=>{const value=createProgram.call(gl);if(value)programs.push(value);return value;});
    install("createBuffer",()=>{const value=createBuffer.call(gl);if(value)buffers.push(value);return value;});
  }catch{restore();return build();}
  try{
    const renderer=build();
    if(renderer.ok||!changed)return renderer;
    failed=true;
    // Defensive path for implementations returning ok=false rather than
    // throwing. The upstream 0.1.0 compile path presently throws.
    try{renderer.dispose();}catch{/* partially initialized */}
  }catch(error){
    failed=true;
    if(!changed)throw error;
  }finally{
    restore();if(failed)freePartial();
  }
  return build();
}
