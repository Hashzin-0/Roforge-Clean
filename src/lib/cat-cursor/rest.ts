export type PetRestClip = "sit" | "loading" | "idle" | "lieDown";
type AwakeClip = Exclude<PetRestClip, "lieDown">;
type RestPhase = PetRestClip | "sleep";

export const petRestLimits = {
 fatigue: [8500, 13400],
 sit: [1550, 3200],
 loading: [1250, 2700],
 idle: [1300, 2400],
} as const;

const between = ([from,to]: readonly [number,number],random:()=>number)=>from+(to-from)*random();

/** The shell owns rest decisions; a returned command is an edge, not a frame. */
export function createPetRest(random:()=>number=Math.random){
 let phase:RestPhase|null=null;
 let fatigue=0,limit:number|null=null,remaining=0,repeats=0,playedLoading=false;
 function start(){
  if(phase!==null)return null;
  limit??=between(petRestLimits.fatigue,random);
  phase="sit";
  remaining=between(petRestLimits.sit,random);
  repeats=1;
  return phase;
 }
 function advance(ms:number,rigClip:string|undefined):PetRestClip|null{
  if(phase==="lieDown"){
   if(rigClip==="sleep")phase="sleep";
   return null;
  }
  if((phase!=="sit"&&phase!=="loading"&&phase!=="idle")||limit===null||!Number.isFinite(ms)||ms<=0)return null;
  fatigue+=ms;
  remaining-=ms;
  if(remaining>0)return null;
  if(phase==="loading")playedLoading=true;
  if(fatigue>=limit&&playedLoading){
   phase="lieDown";
   return phase;
  }
  // Repeated choices extend the current pose, never replay the same clip.
  // Cap repeats so both behaviors show before this bout falls asleep.
  const roll=random();
  const draw:AwakeClip=roll<.45?"sit":roll<.8?"loading":"idle";
  const next:AwakeClip=fatigue>=limit&&!playedLoading?"loading":
   draw===phase&&repeats>=2?(phase==="sit"?"loading":"sit"):draw;
  remaining=between(petRestLimits[next],random);
  if(next===phase){repeats++;return null;}
  phase=next;
  repeats=1;
  return phase;
 }
 const pause=()=>{phase=null;remaining=0;repeats=0;};
 const wake=()=>{pause();fatigue=0;limit=null;playedLoading=false;};
 return {start,advance,pause,wake,get phase(){return phase;},get fatigue(){return fatigue;}};
}
