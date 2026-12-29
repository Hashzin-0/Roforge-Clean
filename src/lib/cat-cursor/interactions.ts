export type Point = {x:number; y:number};
export type PetTarget = "laser" | "amber-laser" | "carrot" | "bone" | "ball" | "rope" | "seed";

export function targetForPet(pet:string):PetTarget {
 if (pet === "orange") return "amber-laser";
 if (pet === "pug") return "ball";
 if (pet === "dachshund") return "rope";
 if (pet === "rabbit") return "carrot";
 if (pet === "hamster") return "seed";
 return pet === "dog" ? "bone" : "laser";
}

export function trackStroke(start:Point, point:Point, alreadyMoved:boolean, threshold=7):boolean {
 return alreadyMoved || Math.hypot(point.x-start.x,point.y-start.y)>=threshold;
}

export function silhouettePath(rings:readonly number[][]):string {
 const num=(n:number)=>Math.round(n*100)/100;
 return rings.map(ring=>{
  if(ring.length<6||ring.length%2||!ring.every(Number.isFinite))return "";
  const end=ring.length;
  let d=`M${num((ring[end-2]+ring[0])/2)} ${num((ring[end-1]+ring[1])/2)}`;
  for(let i=0;i<end;i+=2){
   const next=(i+2)%end;
   d+=`Q${num(ring[i])} ${num(ring[i+1])} ${num((ring[i]+ring[next])/2)} ${num((ring[i+1]+ring[next+1])/2)}`;
  }
  return d+"Z";
 }).join("");
}

export function drawPetTarget(ctx:CanvasRenderingContext2D,{x,y}:Point,kind:PetTarget){
 ctx.save();ctx.translate(x,y);ctx.lineCap="round";ctx.lineJoin="round";
 if(kind==="laser"||kind==="amber-laser"){
  const glow=ctx.createRadialGradient(0,0,0,0,0,12);
  const beam=kind==="laser"?"#ff3849":"#ffae25";
  glow.addColorStop(0,beam);glow.addColorStop(1,beam+"00");
  ctx.fillStyle=glow;ctx.fillRect(-12,-12,24,24);
  ctx.fillStyle="#fff1ef";ctx.beginPath();ctx.arc(0,0,2.5,0,2*Math.PI);ctx.fill();
 }else if(kind==="carrot"){
  ctx.fillStyle="#fb8627";ctx.beginPath();ctx.moveTo(-7,8);ctx.quadraticCurveTo(-6,-4,0,-5);
  ctx.quadraticCurveTo(7,-6,6,0);ctx.quadraticCurveTo(4,4,-7,8);ctx.fill();
  ctx.strokeStyle="#76cb58";ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(3,-4);
  ctx.lineTo(3,-10);ctx.moveTo(3,-4);ctx.lineTo(9,-8);ctx.stroke();
 }else if(kind==="bone"){
  ctx.rotate(-.62);ctx.strokeStyle="#f9e5b8";ctx.lineWidth=4;
  ctx.beginPath();ctx.moveTo(-7,0);ctx.lineTo(7,0);ctx.stroke();
  ctx.fillStyle="#fff5d7";
  for(const dx of [-7,7])for(const dy of [-2,2]){
   ctx.beginPath();ctx.arc(dx,dy,2.9,0,Math.PI*2);ctx.fill();
  }
 }else if(kind==="ball"){
  ctx.fillStyle="#c2ee52";ctx.beginPath();ctx.arc(0,0,6.2,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="#647b28";ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(-4,-4);ctx.quadraticCurveTo(1,0,-3,5);ctx.moveTo(4,-4);ctx.quadraticCurveTo(1,0,4,4);ctx.stroke();
 }else if(kind==="rope"){
  ctx.rotate(-.48);ctx.strokeStyle="#70cce0";ctx.lineWidth=3.4;ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(8,0);ctx.stroke();
  ctx.fillStyle="#baf2ee";for(const x of [-6,-3,0,3,6]){ctx.beginPath();ctx.ellipse(x,0,1.3,2.1,-.4,0,Math.PI*2);ctx.fill();}
 }else{
  ctx.rotate(.4);ctx.fillStyle="#f7ca73";ctx.beginPath();ctx.ellipse(0,0,4,7,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="#8a5630";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-6);ctx.quadraticCurveTo(2,0,0,6);ctx.stroke();
 }
 ctx.restore();
}

/** Short original sound effects; no recording, looping, or autoplay. */
export function playPetCall(ctx:AudioContext,kind:PetTarget,volume:number){
 if(volume<=0)return;
 const specs={
  laser:[540,845,350,.32,870,1.15],
  carrot:[1040,1500,660,.19,1500,2.8],
  bone:[188,284,116,.18,600,.6],
  seed:[1320,1980,890,.15,2000,2.3]
 } as const;
 const voiceKind=kind==="amber-laser"?"laser":kind==="ball"||kind==="rope"?"bone":kind;
 const [from,peak,end,length,resonance,modulation]=specs[voiceKind];
 const t=ctx.currentTime+0.008;
 const voice=ctx.createOscillator(),filter=ctx.createBiquadFilter(),amp=ctx.createGain();
 voice.type=voiceKind==="bone"?"triangle":"sine";
 voice.frequency.setValueAtTime(from,t);
 voice.frequency.exponentialRampToValueAtTime(peak,t+length*.3);
 voice.frequency.exponentialRampToValueAtTime(end,t+length);
 const overtone=ctx.createOscillator(),mix=ctx.createGain();
 overtone.type="triangle";overtone.frequency.setValueAtTime(from*2,t);
 overtone.frequency.exponentialRampToValueAtTime(peak*2,t+length*.3);
 overtone.frequency.exponentialRampToValueAtTime(end*2,t+length);
 mix.gain.value=.22;
 filter.type="bandpass";filter.frequency.value=resonance;filter.Q.value=.85*modulation;
 amp.gain.setValueAtTime(.0001,t);
 amp.gain.exponentialRampToValueAtTime(.072*volume+.0001,t+.024);
 amp.gain.exponentialRampToValueAtTime(.0001,t+length);
 voice.connect(filter);overtone.connect(mix).connect(filter);filter.connect(amp).connect(ctx.destination);
 voice.start(t);overtone.start(t);voice.stop(t+length+.02);overtone.stop(t+length+.02);
 voice.onended=()=>{voice.disconnect();overtone.disconnect();mix.disconnect();filter.disconnect();amp.disconnect();};
}

export type PetTouchIntent = "pending" | "drag" | "scroll" | "control";

/** Only the first movement beyond slop owns the gesture. A turn is not a new swipe. */
export function petTouchIntent(
 intent:PetTouchIntent, start:Point, point:Point, control:boolean, threshold=8,
):PetTouchIntent {
 if(intent!=="pending"||!trackStroke(start,point,false,threshold))return intent;
 const dx=Math.abs(point.x-start.x),dy=Math.abs(point.y-start.y);
 if(dy>=dx)return "scroll";
 return control?"control":"drag";
}
