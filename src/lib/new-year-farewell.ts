import {greetingGlyphs} from "./header-clock";
import {FINALE_BELL,FINALE_END,smooth01} from "./new-year-finale";

export const farewellText=(newYear:number)=>`Até ${newYear+1}`;

export function farewellFrame(text:string,elapsed:number,animated=true){
 const t=elapsed-FINALE_BELL,chars=Array.from(text),age=Math.max(0,t);
 const entrance=greetingGlyphs(age,animated,text);
 const exitStart=27100-FINALE_BELL,exitDuration=FINALE_END-27100;
 const glyphs=chars.map((char,i)=>{
  const g=entrance[i],exit=smooth01((age-exitStart-(animated?i*32:0))/Math.max(1,exitDuration-(animated?(chars.length-1)*32:0)));
  const fadeIn=animated?1:smooth01(age/350);
  return {char:g.char,y:g.y+(animated?exit*.75:0),scale:g.scale*(1-(animated?exit*.12:0)),
   opacity:t<0?0:g.opacity*fadeIn*(1-exit),blur:animated?exit*4:0};
 });
 const enterBeam=animated&&age<550,exitBeam=animated&&age>=exitStart;
 const beam=enterBeam?Math.min(1,age/550):exitBeam?Math.min(1,(age-exitStart)/exitDuration):null;
 return {glyphs,beam,visible:t>=0&&elapsed<FINALE_END,exiting:exitBeam};
}
