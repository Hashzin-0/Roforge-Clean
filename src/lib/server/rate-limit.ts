type Entry={count:number;resetAt:number};
const globalForRateLimit=globalThis as typeof globalThis&{roforgeRateLimit?:Map<string,Entry>;roforgeRateLimitOps?:number};
const store=globalForRateLimit.roforgeRateLimit??new Map<string,Entry>();
globalForRateLimit.roforgeRateLimit=store;
export function checkRateLimit(key:string,limit:number,windowMs:number){
 const now=Date.now();globalForRateLimit.roforgeRateLimitOps=(globalForRateLimit.roforgeRateLimitOps??0)+1;
 if(globalForRateLimit.roforgeRateLimitOps%256===0){for(const [storedKey,value] of store){if(value.resetAt<=now)store.delete(storedKey);}}
 if(!store.has(key)&&store.size>=10000){const oldest=store.keys().next().value as string|undefined;if(oldest)store.delete(oldest);}
 const current=store.get(key);
 if(!current||current.resetAt<=now){store.set(key,{count:1,resetAt:now+windowMs});return {allowed:true,remaining:limit-1,resetAt:now+windowMs};}
 if(current.count>=limit)return {allowed:false,remaining:0,resetAt:current.resetAt};
 current.count+=1;return {allowed:true,remaining:limit-current.count,resetAt:current.resetAt};
}