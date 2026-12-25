export type FooterPulse = { x:number; at:number };
export type FooterContact = { x:number; y:number; strength:number };
export const FOOTER_PULSE_MS=1850;
export const FOOTER_FILL_BOTTOM=77;
export const FOOTER_FILL_TOP=-77;
const clamp=(v:number,low:number,high:number)=>Math.max(low,Math.min(high,v));

export function pushFooterPulse(pulses:FooterPulse[], next:FooterPulse) {
 return [...pulses.filter(p=>next.at-p.at<FOOTER_PULSE_MS).slice(-15),next];
}

export function footerLiquidHeight(x:number, now:number, pulses:readonly FooterPulse[], contact?:FooterContact) {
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
  const center=age*.42;
  const crest=Math.exp(-Math.pow((dx-center)/98,2));
  const onset=1-Math.exp(-age/48);
  const taper=(1-age/FOOTER_PULSE_MS)**2;
  added+=55*crest*onset*taper;
 }
 // Only the energy from clicks saturates; the pointer follows its own Y.
 return clamp(local+110*Math.tanh(added/110),0,FOOTER_FILL_BOTTOM-FOOTER_FILL_TOP);
}
