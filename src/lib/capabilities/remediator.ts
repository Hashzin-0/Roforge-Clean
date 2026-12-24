import {auditCapabilityWithAntivirus,type EnhancedAudit} from "./antivirus";
import {type PackageFile} from "./converter";

export type RemediationChange={file:string;action:"removed-file"|"removed-lines"|"normalized-unicode";lines?:number[];reason:string};
export type RemediationResult={status:"fixed"|"unchanged"|"blocked";originalAudit:EnhancedAudit;verification:EnhancedAudit|null;changes:RemediationChange[];files?:{path:string;content:string}[];warning:string};
const INVISIBLE=/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g;
const BINARY=/\.(?:png|jpe?g|gif|webp|bmp|ico|zip|tar|gz|7z|rar|pdf|exe|dll|so|dylib|wasm|bin|mp3|mp4)$/i;
export async function remediateCapability(files:PackageFile[]):Promise<RemediationResult>{
 const originalAudit=await auditCapabilityWithAntivirus(files);
 const changes:RemediationChange[]=[];
 if(originalAudit.findings.some(f=>f.code==="INCOMPLETE_ANALYSIS"||f.code==="ANTIVIRUS_INCOMPLETE")){
  return {status:"blocked",originalAudit,verification:null,changes,warning:"Auditoria incompleta: nenhuma correção ou liberação foi efetuada."};
 }
 const result:{path:string;content:string}[]=[];
 for(const file of files){
  const fileFindings=originalAudit.findings.filter(f=>f.file===file.path);
  if(file.encoding==="base64"||BINARY.test(file.path)||fileFindings.some(f=>["BINARY_NOT_SCANNED","FILE_SIGNATURE_MISMATCH","MALWARE_DETECTED"].includes(f.code))){
   changes.push({file:file.path,action:"removed-file",reason:"Arquivo binário, incompatível ou infectado isolado; não é seguro tentar desinfectá-lo por edição textual."});
   continue;
  }
  const lines=file.content.split(/\r?\n/);
  const removed=new Set<number>();
  let normalized=false;
  for(const finding of fileFindings){
   if(finding.code==="HIDDEN_UNICODE"){normalized=true;continue;}
   if(finding.line>0&&finding.line<=lines.length)removed.add(finding.line);
  }
  // Never leave the body of a PEM private key or a multi-line script after removing its opening line.
  for(let i=0;i<lines.length;i++){
   if(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(lines[i])){
    for(let j=i;j<lines.length;j++){removed.add(j+1);if(/-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(lines[j])){i=j;break;}}
   }
   if(/<\s*script\b/i.test(lines[i])){
    for(let j=i;j<lines.length;j++){removed.add(j+1);if(/<\s*\/\s*script\s*>/i.test(lines[j])){i=j;break;}}
   }
  }
  const next=lines.filter((_,index)=>!removed.has(index+1)).join("\n").replace(INVISIBLE,"");
  if(removed.size)changes.push({file:file.path,action:"removed-lines",lines:[...removed].sort((a,b)=>a-b),reason:"Linhas sinalizadas por regras de segurança foram removidas sem executar o conteúdo."});
  if(normalized)changes.push({file:file.path,action:"normalized-unicode",reason:"Caracteres Unicode invisíveis e de controle de direção foram removidos."});
  result.push({path:file.path,content:next});
 }
 const viable=result.some(f=>/^(?:SKILL|AGENT)\.md$/i.test(f.path)&&f.content.trim().length>0);
 if(!result.length||!viable)return {status:"blocked",originalAudit,verification:null,changes,warning:"O pacote não mantém um arquivo principal de instruções utilizável; não há resultado seguro para entrega."};
 const verification=await auditCapabilityWithAntivirus(result);
 if(verification.status!=="no-static-indicators"||verification.antivirus.status==="error"){
  return {status:"blocked",originalAudit,verification,changes,warning:"A reauditoria ainda contém achados ou falhou. O pacote potencialmente inseguro não é devolvido."};
 }
 return {status:changes.length?"fixed":"unchanged",originalAudit,verification,changes,files:result,warning:"Correção determinística e reauditoria concluídas. Não há garantia de remoção de todas as ameaças; revise as alterações e teste a funcionalidade antes de instalar."};
}
