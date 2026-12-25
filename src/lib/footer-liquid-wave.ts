export type FooterPulse = { x:number; at:number };
export type FooterContact = { x:number; y:number; strength:number };
export const FOOTER_PULSE_MS=1850;
export const FOOTER_FILL_BOTTOM=77;
export const FOOTER_FILL_TOP=-77;
const clamp=(v:number,low:number,high:number)=>Math.max(low,Math.min(high,v));

/** Travel across the whole viewBox in the same time, regardless of display size. */
function wordmarkCrest(distance:number,age:number,wordWidth:number) {
 const t=age-distance/wordWidth*640;
 if(t<=0)return 0;
 return 132*(1-Math.exp(-t/27))*(.87*Math.exp(-Math.pow((t-95)/104,2))+.13*Math.exp(-t/290));
}

export function pushFooterPulse(pulses:FooterPulse[], next:FooterPulse) {
 return [...pulses.filter(p=>next.at-p.at<FOOTER_PULSE_MS).slice(-15),next];
}

export function footerLiquidHeight(x:number, now:number, pulses:readonly FooterPulse[], contact?:FooterContact, wordWidth?:number) {
 const base=10+3*Math.sin(now/780+x/270);
 const distance=contact?Math.abs(x-contact.x):0;
 const proximity=contact?Math.exp(-Math.pow(distance/123,2)):0;
 const target=contact?clamp(FOOTER_FILL_BOTTOM-contact.y,0,FOOTER_FILL_BOTTOM-FOOTER_FILL_TOP):base;
 const local=base+(target-base)*proximity*(contact?.strength??0);
 let added=0;
 for(const pulse of pulses){
  const age=now-pulse.at;
  if(age<0||age>=FOOTER_PULSE_MS)continue;
  const dx=Math.abs(x-pulse.x);
  if(wordWidth&&wordWidth>0){
   added+=wordmarkCrest(dx,age,wordWidth);
   continue;
  }
  const center=age*.42;
  const crest=Math.exp(-Math.pow((dx-center)/98,2));
  const onset=1-Math.exp(-age/48);
  const taper=(1-age/FOOTER_PULSE_MS)**2;
  added+=55*crest*onset*taper;
 }
 // Only the energy from clicks saturates; the pointer follows its own Y.
 return clamp(local+110*Math.tanh(added/110),0,FOOTER_FILL_BOTTOM-FOOTER_FILL_TOP);
}

export type FooterShock = { hit:number; at:number };
export const FOOTER_SHOCK_MS=2600;

const smoothShock=(value:number)=>{
 const t=clamp(value,0,1);
 return t*t*t*(t*(t*6-15)+10);
};

/** The original 66d6c88 lateral shock and heat envelope, independent of the liquid field. */
export function footerShockwave(index:number,now:number,pulses:readonly FooterShock[]){
 let offset=0,glow=0;
 for(const pulse of pulses){
  const separation=index-pulse.hit;
  const t=(now-pulse.at-Math.abs(separation)*65)/1000;
  if(t<=0||t>=2.12)continue;
  if(t<1.35){
   const q=t/1.35;
   offset+=Math.sign(separation)*23*Math.sin(Math.PI*q)**2*(1-q*.55);
  }
  const heat=smoothShock(t/.32)*(1-smoothShock((t-.32)/1.8));
  glow=1-(1-glow)*(1-heat);
 }
 // Keep the single pulse exact; limit rare spam accumulation to the SVG's margins.
 return {offset:clamp(offset,-46,46),glow};
}
