import {Socket} from "node:net";
import {auditCapability,type Audit,type Finding,type PackageFile} from "./converter";
import {scanInSandbox} from "./sandbox-scanner";
import {classifyClamSignature,prepareScanInputs} from "./scan-inputs";

export type AntivirusStatus="disabled"|"clean"|"infected"|"suspicious"|"error";
export type AntivirusSummary={engine:"clamav"|"clamav+yara";status:AntivirusStatus;scannedFiles:number;totalFiles:number;note:string;isolation:"vercel-sandbox"|"private-clamd"|"static-only"};
export type EnhancedAudit=Audit&{antivirus:AntivirusSummary};
type ScanResult={status:"clean"|"infected"|"suspicious"|"error";signature?:string};
const MAX_REPLY=1024;
function scanWithClamd(content:Buffer,timeLeftMs:number):Promise<ScanResult>{
 const host=process.env.ROFORGE_CLAMAV_HOST?.trim()??"";
 const port=Number(process.env.ROFORGE_CLAMAV_PORT??"3310");
 if(!host||!/^[a-zA-Z0-9][a-zA-Z0-9.-]{0,252}$/.test(host)||!Number.isInteger(port)||port<1||port>65535)return Promise.resolve({status:"error"});
 return new Promise(resolve=>{
  const socket=new Socket();let complete=false;let response="";
  const finish=(result:ScanResult)=>{if(complete)return;complete=true;socket.destroy();resolve(result);};
  socket.setTimeout(Math.max(250,Math.min(8000,timeLeftMs)));
  socket.once("timeout",()=>finish({status:"error"}));
  socket.once("error",()=>finish({status:"error"}));
  socket.once("close",()=>{if(!complete)finish({status:"error"});});
  socket.on("data",chunk=>{
   response+=chunk.toString("utf8");
   if(response.length>MAX_REPLY){finish({status:"error"});return;}
   const end=response.indexOf("\0");if(end<0)return;
   const reply=response.slice(0,end);
   if(/^stream: OK$/.test(reply))finish({status:"clean"});
   else if(/^stream: .{1,200} FOUND$/.test(reply)){
    const signature=reply.slice(8,-6).replace(/[^a-zA-Z0-9_. -]/g,"").slice(0,100);
    const classification=classifyClamSignature(signature);
    finish({status:classification==="malware"?"infected":classification==="review"?"suspicious":"error",signature});
   }
   else finish({status:"error"});
  });
  socket.connect(port,host,()=>{
   const length=Buffer.alloc(4);length.writeUInt32BE(content.length);
   socket.write(Buffer.concat([Buffer.from("zINSTREAM\0"),length,content,Buffer.alloc(4)]));
  });
 });
}
function impactFor(code:string):string{
 if(/CREDENTIAL|SECRET|PRIVATE_KEY|EXFILTRATION|CONCEALED|SENSITIVE|PRIVILEGED/.test(code))return "Confidencialidade de dados, credenciais, identidade ou contexto do usuário.";
 if(/NETWORK|DNS|REMOTE|SSRF/.test(code))return "Saída de rede, integridade dos dados e acessos a serviços externos.";
 if(/BINARY|SIGNATURE|MALWARE|ANTIVIRUS|INCOMPLETE/.test(code))return "Integridade do pacote e confiança na cobertura da verificação.";
 return "Integridade de instruções, execução de código e permissões do agente.";
}
function malwareFinding(file:string,signature?:string):Finding{
 return {code:"MALWARE_DETECTED",severity:"critical",file,line:0,
  message:"Foi detectado um indicador de malware.",
  why:"ClamAV ou YARA encontraram conteúdo com indicadores de ameaça.",
  fix:"Mantenha o arquivo em quarentena e confirme a assinatura com uma análise independente antes de qualquer uso."+(signature?" Assinatura: "+signature:"")};
}
function reviewFinding(file:string,signature?:string):Finding{
 return {code:"ANTIVIRUS_INDICATOR",severity:"high",file,line:0,
  message:"Um indicador heurístico exige revisão.",
  why:"Uma regra heurística pode corresponder a código legítimo. O resultado não confirma infecção.",
  fix:"Revise a finalidade do trecho sinalizado e a origem do arquivo antes de aprovar."+(signature?" Regra: "+signature:"")};
}
export async function auditCapabilityWithAntivirus(inputFiles:PackageFile[],preflight?:Audit):Promise<EnhancedAudit>{
 // Preflight rejects traversal, masqueraded content and oversized uploads before any VM work.
 const base=preflight??auditCapability(inputFiles);
 const findings:Finding[]=[...base.findings];
 // Do not launch expensive scanners for inputs already rejected by complexity caps.
 if(base.findings.some(f=>f.code==="INPUT_RESOURCE_LIMIT"||f.code==="INCOMPLETE_ANALYSIS")){
  return {...base,antivirus:{engine:"clamav",status:"disabled",scannedFiles:0,totalFiles:inputFiles.length,
   isolation:"static-only",note:"Pacote bloqueado por limite de complexidade; scanners não foram iniciados."}};
 }
 const snapshotConfigured=Boolean(process.env.ROFORGE_SANDBOX_SNAPSHOT_ID?.trim());
 const clamdConfigured=Boolean(process.env.ROFORGE_CLAMAV_HOST?.trim());
 const antivirus:AntivirusSummary={engine:"clamav",status:"disabled",scannedFiles:0,
  totalFiles:inputFiles.length,isolation:"static-only",
  note:"Somente análise estática inerte; ausência de indicadores não prova que o pacote seja seguro."};
 if(snapshotConfigured){
  const result=await scanInSandbox(inputFiles);
  if(result.status==="clean"||result.status==="infected"||result.status==="suspicious"){
   antivirus.engine="clamav+yara";
   antivirus.isolation="vercel-sandbox";
   antivirus.status=result.status;
   antivirus.scannedFiles=inputFiles.length;
   if(result.status==="infected"){
    for(const index of result.detectedFiles){
     const signature=result.signals?.find(signal=>signal.originalIndex===index&&signal.kind==="malware")?.signature;
     findings.push(malwareFinding(inputFiles[index].path,signature));
    }
    
    antivirus.note="Scanner isolado detectou indicadores de malware. Pacote bloqueado.";
   }else if(result.status==="suspicious"){
    for(const signal of result.signals??[])findings.push(reviewFinding(inputFiles[signal.originalIndex].path,signal.signature));
    antivirus.note="Indicadores heurísticos encontrados. Revisão humana necessária para distinguir código legítimo.";
   }else{
    antivirus.note="ClamAV e YARA concluíram no sandbox sem rede. A análise estática continua obrigatória; resultado limpo não garante ausência de malware.";
   }
  }else{
   antivirus.status="error";
   antivirus.note="Cota, indisponibilidade ou falha do scanner isolado; tentativa de fallback seguro.";
  }
 }
 if((!snapshotConfigured||antivirus.status==="error")&&clamdConfigured){
  antivirus.engine="clamav";antivirus.isolation="private-clamd";
  antivirus.status="clean";antivirus.scannedFiles=0;
  const deadline=Date.now()+20_000;
  let scanInputs:ReturnType<typeof prepareScanInputs>;
  try{scanInputs=prepareScanInputs(inputFiles);}catch{scanInputs=[];antivirus.status="error";}
  const completed=new Set<number>();
  for(const input of scanInputs){
   if(Date.now()>=deadline){antivirus.status="error";break;}
   const scanned=await scanWithClamd(input.content,deadline-Date.now());
   if(scanned.status==="error"){antivirus.status="error";break;}
   completed.add(input.originalIndex);antivirus.scannedFiles=completed.size;
   if(scanned.status==="suspicious"){
    if(antivirus.status!=="infected")antivirus.status="suspicious";
    findings.push(reviewFinding(inputFiles[input.originalIndex].path,scanned.signature));
   }
   if(scanned.status==="infected"){
    antivirus.status="infected";
    findings.push(malwareFinding(inputFiles[input.originalIndex].path,scanned.signature));
   }
  }
  antivirus.note=antivirus.status==="clean"?"ClamAV privado concluiu a inspeção. Nenhum conteúdo foi executado.":
   antivirus.status==="infected"?"ClamAV privado identificou assinatura de malware; pacote bloqueado.":
   antivirus.status==="suspicious"?"ClamAV privado encontrou indicadores heurísticos para revisão.":
   "ClamAV privado falhou ou excedeu prazo; não é possível liberar o pacote.";
 }
 if(antivirus.status==="error"){
  findings.push({code:"ANTIVIRUS_INCOMPLETE",severity:"critical",file:"(package)",line:0,
   message:"A verificação antivírus configurada não foi concluída.",
   why:"Limite, indisponibilidade ou erro do scanner impedem validar o pacote.",
   fix:"Repita a auditoria quando houver capacidade. A API nunca executa os anexos no host."});
 }
 if(antivirus.status==="disabled")antivirus.note="Scanner não provisionado; somente triagem estática inerte e binários bloqueados.";
 const enriched=findings.map(f=>({...f,affects:impactFor(f.code),
  fixWhy:"A alteração visa restringir o comportamento suspeito; reauditoria é necessária."}));
 const blocked=base.status==="blocked"||enriched.some(f=>f.severity==="critical"||f.code==="BINARY_NOT_SCANNED"||f.code==="FILE_SIGNATURE_MISMATCH"||f.code==="RBXMX_INVALID_OR_UNSUPPORTED");
 return {...base,status:blocked?"blocked":enriched.length?"review-required":"no-static-indicators",findings:enriched,antivirus,disclaimer:antivirus.isolation==="static-only"?base.disclaimer:"Triagem estática e varredura de assinaturas ClamAV"+(antivirus.engine==="clamav+yara"?"/YARA":"")+" concluídas ou tentadas. Nunca foi executado conteúdo do pacote. Formatos sem inspeção estática permanecem bloqueados. Não há garantia de detecção absoluta."};
}
