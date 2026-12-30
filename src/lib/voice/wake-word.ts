/** Match the assistant name or a greeting followed by the name. */
export function matchesWakeWord(text:string, finished=false):boolean {
 const normalized=text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()
  .replace(/[^a-z0-9]+/g," ").trimStart();
 const match=/^(?:gui|(?:hey|hei|ei|oi|ola|e ai|eai|opa|fala|hello|hi|bom dia|boa tarde|boa noite) *gui)(?= |$)/.exec(normalized);
 if(!match)return false;
 // Do not confuse the beginning of "guia" or "Guilherme" with the name.
 return finished||match.index+match[0].length<normalized.length||/[^a-z0-9]$/i.test(text);
}

/** Accept both cumulative and incremental transcription messages. */
export function appendWakeTranscript(previous:string, fragment:string):string {
 if(!fragment)return previous;
 if(fragment.startsWith(previous))return fragment.slice(-160);
 if(previous.endsWith(fragment))return previous;
 const overlap=Math.min(previous.length,fragment.length,40);
 for(let n=overlap;n>=2;n--)if(previous.slice(-n)===fragment.slice(0,n))return (previous+fragment.slice(n)).slice(-160);
 if(/[a-zÀ-ÿ]$/i.test(previous)&&/^[A-ZÀ-Ý]/.test(fragment))return (previous+" "+fragment).slice(-160);
 return (previous+fragment).slice(-160);
}

/** Local routing keeps explicit calls usable when the optional intent provider is unavailable. */
export function localVoiceIntent(text:string,conversation:boolean,pending=false):"addressed"|"farewell"|"ambient"|"ambiguous"|"confirm"|"decline"|null {
 const t=text.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
 if(!t)return null;
 if(pending&&/^(?:sim|sou eu|com voce|isso|foi)[.! ,]*$/.test(t))return "confirm";
 if(pending&&/^(?:nao|nao foi|era outra pessoa)[.! ,]*$/.test(t))return "decline";
 if(/^(?:tchau|falou|adeus|ate logo)\s+gui\b/.test(t))return "farewell";
 if(matchesWakeWord(t,true)){
  if(/\b(?:tchau|falou|desligar|desligue|ate logo|pode ir)\b/.test(t))return "farewell";
  return "addressed";
 }
 if(/^(?:tchau|falou|adeus|pode desligar|desligue|pode ir)[.! ]*$/.test(t))return conversation?"farewell":null;
 if(/^(?:tchau|falou|adeus|ei|oi|hey|ola|opa|fala)\s+(?:amor|mae|pai|luis|luiz|maria|joao|pedro|ana|carlos)\b/.test(t))return "ambient";
 if(!conversation)return null;
 // In an already open exchange a trailing, separated vocative is explicit too.
 // "O Gui", "para o Gui", reported speech and unnamed bystanders are not calls.
 if(/,\s*gui[?!.]*$/.test(t)&&/^(?:(?:voce|tu)\s+(?:pode|poderia|consegue|sabe)|(?:abre|abra|mostre|mostra|busque|procure|explique|explica|crie|cria|pesquise)\b)/.test(t)&&
    !/^.*(?:[:"“”]|\b(?:disse|falou|perguntou|pergunta|diga|diz)\b).*?,\s*gui[?!.]*$/.test(t))return "addressed";
 if(/^(?:abra|abre|mostre|mostra|crie|cria|busque|procure|pesquise|explique|explica|qual|quais|como|onde|por que|me|pode|quero|obrigad[oa]|valeu|sim|nao)\b/.test(t))return "addressed";
 return "ambiguous";
}

// Permission is not a request to keep the microphone open. Arming is
// deliberately memory-only: a navigation within this app can retain it, but
// a refresh/new tab must never resume capture on its own.
let wakeSessionArmed=false;
export function isWakeSessionArmed():boolean { return wakeSessionArmed; }
export function setWakeSessionArmed(armed:boolean):void {
 if(wakeSessionArmed===armed)return;
 wakeSessionArmed=armed;
 if(typeof window!=="undefined")window.dispatchEvent(new Event("roforge-wake-session"));
}

const consentKey="roforge.voice.wake-consent";
export function hasWakeConsent():boolean {
 try{return localStorage.getItem(consentKey)==="yes";}catch{return false;}
}
export function saveWakeConsent(allowed:boolean):void {
 if(!allowed)setWakeSessionArmed(false);
 try{if(allowed)localStorage.setItem(consentKey,"yes");else localStorage.removeItem(consentKey);}catch{/* Storage unavailable. */}
 window.dispatchEvent(new Event("roforge-wake-consent"));
}

/** Preserve enough of a completed turn for contextual classification. */
export function mergeIntentTranscript(previous:string, fragment:string):string {
 if(!fragment)return previous;
 if(fragment.startsWith(previous))return fragment.slice(-2000);
 if(previous.endsWith(fragment))return previous;
 return (previous+fragment).slice(-2000);
}
