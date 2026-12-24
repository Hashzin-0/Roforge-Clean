import { NextRequest,NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "./rate-limit";
import { readBoundedJson,getRateLimitKey,containsUnscannedImage } from "./request-guard";
import { convertDimensional,transferMotion,transferStyle,UiConversionError } from "@/lib/ui/conversion-engines";

export type ConversionOperation="dimensional"|"style"|"motion";
export async function engineConvert(request:NextRequest,operation:ConversionOperation){
  const key="conversion:"+operation+":"+getRateLimitKey(request);
  if(!checkRateLimit(key,12,60_000).allowed)return NextResponse.json({error:{code:"RATE_LIMITED"}},{status:429});
  const input=await readBoundedJson(request,8_000_000);
  if(!input.ok)return input.response;
  if(containsUnscannedImage(input.data))
    return NextResponse.json({error:{code:"BINARY_NOT_SCANNED",message:"Resolva anexos antes da transformação."}},{status:415});
  try{
    const result=operation==="dimensional"?convertDimensional(input.data):
      operation==="style"?transferStyle(input.data):transferMotion(input.data);
    return NextResponse.json(result,{headers:{"Cache-Control":"no-store"}});
  }catch(error){
    const invalid=error instanceof z.ZodError;
    return NextResponse.json({error:{code:invalid?"VALIDATION_FAILED":
      error instanceof UiConversionError?error.code:"CONVERSION_FAILED",
      message:invalid?"Documento ou parâmetros inválidos.":
        error instanceof UiConversionError?error.message:"Falha na transformação.",
      ...(invalid?{issues:error.issues.slice(0,12).map(i=>({path:i.path.join("."),message:i.message}))}:{})}},
      {status:invalid?400:422,headers:{"Cache-Control":"no-store"}});
  }
}
