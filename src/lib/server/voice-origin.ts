/** Apply the same origin gate to ephemeral tokens and client diagnostics. */
export function isVoiceSameOrigin(request:Request):boolean{
 const origin=request.headers.get("origin");
 const host=request.headers.get("x-forwarded-host")?.split(",")[0]?.trim()??request.headers.get("host");
 if(!origin||!host)return false;
 try{
  const url=new URL(origin);
  return url.host.toLowerCase()===host.toLowerCase()
   &&(url.protocol==="https:"||(url.protocol==="http:"&&["localhost","127.0.0.1"].includes(url.hostname)));
 }catch{return false;}
}
