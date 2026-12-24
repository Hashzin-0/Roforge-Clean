import { auditCapabilityWithAntivirus } from "./antivirus";
import { checkPublicationFormat, publicationStaticAudit, type PublicationKind } from "./publication-format";
import type { Audit, PackageFile } from "./converter";

export async function auditPublication(kind: PublicationKind, files: PackageFile[]) {
  if (files.some(f=>Buffer.byteLength(f.content,f.encoding==="base64"?"base64":"utf8")>1_000_000 ||
      f.encoding==="base64" && !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(f.content)) ||
      files.reduce((n,f)=>n+Buffer.byteLength(f.content,f.encoding==="base64"?"base64":"utf8"),0)>1_500_000)
    throw new Error("PUBLICATION_RESOURCE_LIMIT");
  const format = checkPublicationFormat(kind, files);
  let base: Audit;
  try { base = publicationStaticAudit(kind, files); }
  catch {
    base = {status:"blocked",findings:[{code:"UNSUPPORTED_PACKAGE",severity:"critical",file:"(package)",line:0,
      message:"O pacote contém arquivos sem inspeção compatível.",why:"A análise estática não conseguiu validar todos os arquivos.",
      fix:"Use os formatos indicados para o tipo selecionado."}],disclaimer:"Conteúdo não executado.",llmInstruction:"Revise o pacote."};
  }
  // Keyword matches are review signals. Keep structural failures and exposed secrets blocked.
  const reviewOnly = new Set(["PROMPT_INJECTION_OR_EXFILTRATION","INSTRUCTION_EXFILTRATION",
    "CONCEALED_ACTION","REMOTE_PIPE_EXECUTION","DESTRUCTIVE_COMMAND"]);
  base = {...base,findings:base.findings.map(f=>reviewOnly.has(f.code)?{...f,severity:"high" as const}:f)};
  if (base.status==="blocked" && !base.findings.some(f=>f.severity==="critical"||
      ["BINARY_NOT_SCANNED","FILE_SIGNATURE_MISMATCH","RBXMX_INVALID_OR_UNSUPPORTED"].includes(f.code)))
    base.status=base.findings.length?"review-required":"no-static-indicators";
  if (!format.ok) {
    base = {...base,status:"blocked",findings:[...base.findings,{code:"PUBLICATION_HEADER_UNSUPPORTED",severity:"high",
      file:"(package)",line:0,message:format.reason,why:"O cabeçalho não corresponde aos formatos suportados para este tipo.",
      fix:"Confira o tipo selecionado e envie um cabeçalho compatível para nova análise."}]};
  }
  const audit = await auditCapabilityWithAntivirus(files, base);
  return { ...audit, format };
}

export function reviewDisposition(findings: Array<{code:string}>) {
  const codes = new Set(findings.map(f=>f.code));
  const lock = codes.has("MALWARE_DETECTED");
  const hold = lock || (codes.has("PROMPT_INJECTION_OR_EXFILTRATION") &&
    (codes.has("INSTRUCTION_EXFILTRATION") || codes.has("CONCEALED_ACTION")));
  return {hold,lock};
}
