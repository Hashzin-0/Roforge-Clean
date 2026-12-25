import type {VoicePing} from "./dev-mode";

const cues:Record<VoicePing,Array<{hz:number;at:number;duration:number}>>={
 success:[{hz:680,at:0,duration:.075},{hz:940,at:.085,duration:.115}],
 working:[{hz:460,at:0,duration:.045},{hz:460,at:.085,duration:.045},{hz:460,at:.17,duration:.075}],
 failure:[{hz:540,at:0,duration:.1},{hz:245,at:.12,duration:.19}],
};

export function playVoicePing(context:AudioContext,destination:AudioNode,cue:VoicePing){
 if(context.state==="suspended")void context.resume().catch(()=>{});
 const start=context.currentTime+.012;
 for(const pulse of cues[cue]){
  const osc=context.createOscillator(),gain=context.createGain(),at=start+pulse.at;
  osc.type=cue==="failure"?"triangle":"sine";
  osc.frequency.setValueAtTime(pulse.hz,at);
  gain.gain.setValueAtTime(.0001,at);
  gain.gain.exponentialRampToValueAtTime(.16,at+.008);
  gain.gain.exponentialRampToValueAtTime(.0001,at+pulse.duration);
  osc.connect(gain);gain.connect(destination);
  osc.start(at);osc.stop(at+pulse.duration);
  osc.onended=()=>{osc.disconnect();gain.disconnect();};
 }
}
