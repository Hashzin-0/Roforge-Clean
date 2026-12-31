/** UTC is the transport clock; the IANA zone is used only to determine
 * which local calendar midnight the user means. Never infer the zone from
 * a fixed UTC offset: DST and non-hour offsets are legitimate. */
export const browserTimeZone=()=>{
 try{return Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC";}catch{return "UTC";}
};
type Calendar={year:number;month:number;day:number;hour:number;minute:number;second:number};
const formats=new Map<string,Intl.DateTimeFormat>();
function formatter(zone:string){
 let f=formats.get(zone);
 if(!f){
  try{f=new Intl.DateTimeFormat("en-CA",{timeZone:zone,calendar:"gregory",numberingSystem:"latn",
   year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});}
  catch{return formatter("UTC");}
  formats.set(zone,f);
 }
 return f;
}
export function zonedCalendar(epoch:number,zone=browserTimeZone()):Calendar{
 const p:Record<string,number>={};
 for(const part of formatter(zone).formatToParts(new Date(epoch)))if(part.type!=="literal")p[part.type]=Number(part.value);
 return {year:p.year,month:p.month,day:p.day,hour:p.hour%24,minute:p.minute,second:p.second};
}
const asUtc=(p:Calendar)=>Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);
const dayKey=(p:Calendar)=>p.year*10000+p.month*100+p.day;
const midnightCache=new Map<string,number>();
/** Earliest instant of the local January 1 date. This also handles zones
 * that change offset at midnight or skip the 00:00 wall-clock minute. */
export function zonedNewYearMidnight(year:number,zone=browserTimeZone()){
 const key=zone+":"+year,cached=midnightCache.get(key);if(cached!==undefined)return cached;
 const nominal=Date.UTC(year,0,1),target=year*10000+101;
 const offsets=new Set<number>();
 for(let h=-36;h<=36;h+=6){
  const t=nominal+h*3600000,p=zonedCalendar(t,zone);
  offsets.add(asUtc(p)-Math.floor(t/1000)*1000);
 }
 const candidates:number[]=[];
 for(const offset of offsets){
  const t=nominal-offset,p=zonedCalendar(t,zone);
  if(dayKey(p)===target&&p.hour===0&&p.minute===0&&p.second===0)candidates.push(t);
 }
 let result:number;
 if(candidates.length)result=Math.min(...candidates);
 else{
  // Nonexistent local midnight: find the first instant of the date.
  let lo=nominal-36*3600000,hi=nominal+36*3600000;
  while(hi-lo>1){const m=Math.floor((lo+hi)/2);if(dayKey(zonedCalendar(m,zone))>=target)hi=m;else lo=m;}
  result=hi;
 }
 if(midnightCache.size>64)midnightCache.clear();midnightCache.set(key,result);return result;
}
export function nextLocalNewYear(epoch:number,zone=browserTimeZone()){
 const p=zonedCalendar(epoch,zone);
 return zonedNewYearMidnight(p.month===1&&p.day===1?p.year:p.year+1,zone);
}

export type ClockProbe={receivedAtMs:number;sentAtMs:number};
export type UtcClock={now():number;revision():number;synced():boolean;sync():Promise<boolean>;dispose():void};
type ClockDeps={monotonic?:()=>number;wall?:()=>number;fetcher?:typeof fetch;timeoutMs?:number;samples?:number};
/** Estimate server UTC at receipt using half of the network RTT, excluding
 * server processing. The fastest of three probes minimizes queueing error.
 * Between probes a monotonic clock avoids jumps from device clock changes. */
export function createUtcClock(deps:ClockDeps={}):UtcClock{
 const mono=deps.monotonic??(()=>typeof performance!=="undefined"?performance.now():Date.now());
 const wall=deps.wall??Date.now,fetcher=deps.fetcher??fetch;
 let anchorMono=mono(),anchorEpoch=wall(),rev=0,ok=false,dead=false,lastSync=-Infinity,inflight:Promise<boolean>|undefined;
 const controllers=new Set<AbortController>();
 const now=()=>anchorEpoch+Math.max(0,mono()-anchorMono);
 async function probe(){
  const c=new AbortController();controllers.add(c);
  const timer=setTimeout(()=>c.abort(),deps.timeoutMs??2500);
  const p0=mono();
  try{
   const response=await fetcher("/api/v1/clock?sample="+Math.random().toString(36).slice(2),{
    cache:"no-store",signal:c.signal,credentials:"same-origin"
   });
   if(!response.ok)return;
   const data=await response.json() as Partial<ClockProbe>,p1=mono();
   if(!Number.isFinite(data.receivedAtMs)||!Number.isFinite(data.sentAtMs))return;
   const received=data.receivedAtMs!,sent=data.sentAtMs!,processing=sent-received;
   const rtt=p1-p0,network=Math.max(0,rtt-processing);
   if(processing<0||rtt-processing < -2||rtt>(deps.timeoutMs??2500)+1000||sent<1_500_000_000_000)return;
   return {network,epoch:sent+network/2,at:p1};
  }catch{return;}finally{clearTimeout(timer);controllers.delete(c);}
 }
 async function sync(){
  if(dead)return false;
  if(inflight)return inflight;
  if(ok&&mono()-lastSync<15000)return false;
  inflight=(async()=>{
   const count=Math.max(1,Math.min(3,Math.floor(deps.samples??3)));
   const results=await Promise.all(Array.from({length:count},()=>probe()));
   if(dead)return false;
   const best=results.filter((x):x is NonNullable<typeof x>=>!!x).sort((a,b)=>a.network-b.network)[0];
   if(!best)return false;
   const m=mono(),estimate=best.epoch+Math.max(0,m-best.at),changed=!ok||Math.abs(estimate-now())>2;
   if(changed){anchorEpoch=estimate;anchorMono=m;rev++;}
   ok=true;lastSync=m;return changed;
  })();
  try{return await inflight;}finally{inflight=undefined;}
 }
 function dispose(){dead=true;for(const c of controllers)c.abort();controllers.clear();}
 return {now,revision:()=>rev,synced:()=>ok,sync,dispose};
}
