import {defaultStyle,duration,type Rect,type WaveStyle} from "distortion-waves";

/** Shared geometry and official MIT center recipe for the GPU and optical
 * renderer. The scene owns timing, controls and foreground masks.
 * https://libraries.dev/waves
 * https://github.com/Jakubantalik/Libraries.dev/tree/main/packages/distortion-waves
 */
type WaveGeometry={width:number;height:number;scale:number;pixelWidth:number;pixelHeight:number};
const PHONE_AREA=393*852;
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));

/** Same point-scale formula as the library controller. Keep the source
 * canvas's full backing resolution; only the GPU's hard texture-size limit
 * can constrain it. No detail or center-recipe parameters are reduced. */
export function newYearDistortionGeometry(w:number,h:number,dpr=1,maxTextureSize=4096):WaveGeometry{
  w=Math.max(1,w);h=Math.max(1,h);
  const scale=clamp(Math.sqrt(w*h/PHONE_AREA),.6,2.2);
  const resolution=Math.min(Math.max(.5,dpr),maxTextureSize/w,maxTextureSize/h);
  return {width:w/scale,height:h/scale,scale,
    pixelWidth:Math.max(1,Math.round(w*resolution)),pixelHeight:Math.max(1,Math.round(h*resolution))};
}
export function newYearDistortionSource(x:number,y:number,w:number,h:number,scale:number):Rect{
  const size=18;
  return {x:clamp(x,0,w)/scale-size/2,y:clamp(y,0,h)/scale-size/2,w:size,h:size};
}
export function newYearDistortionStyle():WaveStyle{
  // The viewport is not a rounded card. Otherwise the official center
  // timing, lens, chromatic parameters, particles and green palette stand.
  return {...defaultStyle("center"),cornerRadius:0};
}
export const NEW_YEAR_DISTORTION_DURATION_MS=duration(newYearDistortionStyle())*1000;
