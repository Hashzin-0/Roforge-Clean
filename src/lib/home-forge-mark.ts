/** Geometric wordmark shared by the server-rendered mark and the canvas stencil. */
export const FORGE_MARK_VIEWBOX="-18 -12 800 136";
export const FORGE_MARK_WIDTH=800;
export const FORGE_MARK_HEIGHT=136;
export const FORGE_MARK_SKEW=-8;
const glyphs:Record<string,{width:number;path:string}>={
 R:{width:104,path:"M0 0H78L104 23V49L80 69L108 112H74L48 72H28V112H0Z M28 23V49H67L77 40V32L67 23Z"},
 O:{width:100,path:"M20 0H80L100 21V91L80 112H20L0 91V21Z M29 25L26 30V82L31 87H70L74 82V30L69 25Z"},
 F:{width:92,path:"M0 0H92V25H28V45H78V69H28V112H0Z"},
 G:{width:104,path:"M21 0H81L102 21V38H74V30L69 25H32L27 30V82L32 87H69L76 81V70H52V49H104V91L82 112H21L0 91V21Z"},
 E:{width:94,path:"M0 0H94V25H28V44H79V67H28V87H94V112H0Z"}
};
export const FORGE_GLYPHS=Array.from("ROFORGE").map((letter,index)=>{
 const x=Array.from("ROFORGE").slice(0,index).reduce((n,ch)=>n+glyphs[ch].width+11,0);
 return {...glyphs[letter],x};
});
// Angular R and the tilted, open square from the Roforge mark. The stencil is
// subtracted, not painted black, so it remains transparent in both renderers.
export const FORGE_SYMBOL="M8 122L31 14H106L139 39L132 67L104 80L146 122H104L72 86H49L40 122Z M56 38L51 62H95L108 50L97 38Z M117 0L137 8L129 28L109 20Z M119 8L116 16L124 19L127 11Z";
export const FORGE_SYMBOL_TRANSFORM="translate(306 5) scale(.83)";
export const FORGE_INTRO_MS=2600;
export const clamp=(n:number)=>Math.max(0,Math.min(1,n));
export function smooth(a:number,b:number,x:number){const t=clamp((x-a)/(b-a));return t*t*(3-2*t);}
export function forgeIntroPhase(progress:number){
 const p=clamp(progress);
 return {burn:clamp((p-.17)/.65),handoff:smooth(.62,1,p),content:smooth(.76,1,p)};
}
/** Coherent, deterministic heat front; bottom burns before the upper edge. */
export function forgeBurnThreshold(x:number,y:number){
 const wave=Math.sin(x*.053+y*.071)*.045+Math.sin(x*.113-y*.087)*.028+Math.sin(x*.021)*.044;
 return Math.max(.012,Math.min(.975,.045+.79*(1-clamp(y/112))+wave));
}
