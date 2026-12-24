import { NextResponse } from "next/server";
export type JsonReadResult = { ok:true; data:unknown } | { ok:false; response:NextResponse };
export async function readBoundedJson(request:Request,maxBytes:number):Promise<JsonReadResult>{
 const contentType=request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
 if(contentType!=="application/json")return {ok:false,response:NextResponse.json({error:{code:"UNSUPPORTED_MEDIA_TYPE",message:"Envie application/json."}},{status:415})};
 const declared=Number(request.headers.get("content-length")??"0");
 if(Number.isFinite(declared)&&declared>maxBytes)return {ok:false,response:NextResponse.json({error:{code:"PAYLOAD_TOO_LARGE",message:"Corpo excede o limite permitido."}},{status:413})};
 const reader=request.body?.getReader();if(!reader)return {ok:false,response:NextResponse.json({error:{code:"INVALID_JSON",message:"Corpo JSON ausente."}},{status:400})};
 const chunks:Uint8Array[]=[];let total=0;
 try{
  while(true){const part=await reader.read();if(part.done)break;total+=part.value.byteLength;if(total>maxBytes){await reader.cancel();return {ok:false,response:NextResponse.json({error:{code:"PAYLOAD_TOO_LARGE",message:"Corpo excede o limite permitido."}},{status:413})};}chunks.push(part.value);}
  const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  const raw=new TextDecoder("utf-8",{fatal:true}).decode(bytes);return {ok:true,data:JSON.parse(raw) as unknown};
 }catch{return {ok:false,response:NextResponse.json({error:{code:"INVALID_JSON",message:"Corpo JSON inválido ou codificação inválida."}},{status:400})};}
}
export function getRateLimitKey(request:Request):string{
 // Vercel overwrites these proxy headers and strips spoofed client values.
 // Outside the trusted platform use one shared conservative bucket.
 const raw=process.env.VERCEL?(request.headers.get("x-vercel-forwarded-for")||request.headers.get("x-forwarded-for")||""):"";
 const candidate=raw.split(",")[0]?.trim()??"";
 const ipv4=/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/;
 const ipv6=/^[0-9a-f:]{2,45}$/i;
 return ipv4.test(candidate)||ipv6.test(candidate)?candidate:"unknown";
}
export function safeApiError(error:unknown,fallbackCode:string,fallbackMessage:string){
 const e=error as {statusCode?:number;audit?:unknown;conversionWarnings?:unknown}|null;
 const status=e?.statusCode===409||e?.statusCode===415||e?.statusCode===422?e.statusCode:400;
 const code=status===422?"AUDIT_BLOCKED":status===415?"UNSUPPORTED_FILE_TYPE":status===409?"REVIEW_OR_APPROVAL_REQUIRED":fallbackCode;
 const message=status===422?"Pacote bloqueado pelas verificações de segurança.":status===415?"Tipo de arquivo não suportado ou não inspecionável.":status===409?"Revisão e aprovação explícita necessárias.":fallbackMessage;
 return NextResponse.json({error:{code,message},...(e?.audit?{audit:e.audit}:{}),...(e?.conversionWarnings?{conversionWarnings:e.conversionWarnings}:{})},{status});
}
export function containsUnscannedImage(value:unknown):boolean{
 if(Array.isArray(value))return value.some(containsUnscannedImage);
 if(!value||typeof value!=="object")return false;
 const record=value as Record<string,unknown>;
 if(Object.prototype.hasOwnProperty.call(record,"uploadedImage"))return true;
 return Object.values(record).some(containsUnscannedImage);
}
