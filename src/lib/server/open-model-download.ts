import {createHash} from "node:crypto";
import {openModelUrl,type OpenModelSource} from "../open-models";

export async function downloadOpenModel(remote:OpenModelSource,fetcher:typeof fetch=fetch){
 const response=await fetcher(openModelUrl(remote),{redirect:"error",cache:"no-store",signal:AbortSignal.timeout(30000)});
 if(!response.ok||!response.body)throw new Error("SOURCE_UNAVAILABLE");
 const reader=response.body.getReader();const chunks:Uint8Array[]=[];let length=0;
 try {
  for(;;){const part=await reader.read();if(part.done)break;length+=part.value.length;
   if(length>remote.bytes)throw new Error("SIZE_MISMATCH");chunks.push(part.value);}
 }finally{await reader.cancel().catch(()=>undefined);}
 const bytes=Buffer.concat(chunks);
 if(length!==remote.bytes||bytes.length<12||bytes.toString("ascii",0,4)!=="glTF"||
    bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==length)throw new Error("INVALID_GLB");
 if(remote.source==="papy"&&createHash("sha1").update("blob "+length+"\0").update(bytes).digest("hex")!==remote.id)
  throw new Error("SOURCE_MISMATCH");
 if((remote.source==="polygonal"||remote.source==="kayquer-agro")&&createHash("sha256").update(bytes).digest("hex")!==remote.id)
  throw new Error("SOURCE_MISMATCH");
 return bytes;
}
