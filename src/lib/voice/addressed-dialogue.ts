import {parseVoiceIntent, type VoiceIntent} from "./intent";
import {mergeIntentTranscript,matchesWakeWord} from "./wake-word";

/** Private to one live socket. Never store or send ambient audio or a transcript to logs. */
export const CONFIRM_FOR_MS=20_000;
export class AddressConfirmation {
  private item:{text:string;askedAt:number|null}|null=null;
  hold(text:string){this.item={text,askedAt:null};}
  clear(){this.item=null;}
  get waiting(){return this.item!==null;}
  ask(at:number){
    if(!this.item||this.item.askedAt!==null)return false;
    this.item.askedAt=at;
    return true;
  }
  context(at:number){
    const item=this.item;
    return item&&item.askedAt!==null&&at-item.askedAt>=0&&at-item.askedAt<=CONFIRM_FOR_MS?item.text:undefined;
  }
  consume(at:number){
    const text=this.context(at);
    this.clear();
    return text;
  }
}

/** Local negative decisions are final. The existing opt-in provider may resolve only uncertainty. */
export async function resolveAddressIntent(local:VoiceIntent|null, classify:()=>Promise<unknown>):Promise<VoiceIntent|null>{
  if(local!==null&&local!=="ambiguous")return local;
  try{
    const result=parseVoiceIntent(await classify());
    // The text-only provider must never promote a local acoustic/recipient uncertainty
    // into execution. It may suppress a likely bystander instead of bothering them.
    if(local==="ambiguous")return result==="ambient"||result==="decline"?result:local;
    // Only a locally recognized explicit yes may release the saved request.
    return result==="confirm"?local:result??local;
  }catch{return local;}
}

/** Wake detection and turn intent consume the same utterance, not just its last ASR fragment. */
export function wakeToIntent(wake:string,fragment:string){
  return mergeIntentTranscript(wake,fragment);
}

/** An invocation alone activates the session, not an arbitrary tool. */
export function isWakeGreeting(text:string){
  return matchesWakeWord(text,true)&&/\bgui[\s!?.:,]*$/iu.test(text)&&
    !/\bgui\b[\s\S]+\bgui\b/iu.test(text);
}

/** This is a new text turn, never the tool calls generated for the unconfirmed turn or its "sim". */
export function confirmedTurn(text:string){
  return {clientContent:{turns:[{role:"user",parts:[{text:
    "Confirmo que este pedido foi dirigido a você. Atenda somente ao pedido a seguir, com as verificações habituais, sem repetir a pergunta sobre o destinatário. Pedido: "+JSON.stringify(text)
  }]}],turnComplete:true}};
}
