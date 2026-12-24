"use client";

import styles from "./audit-report.module.css";

type RecordValue = Record<string, unknown>;
const record = (value: unknown): RecordValue => value && typeof value === "object" && !Array.isArray(value) ? value as RecordValue : {};
const labels: Record<string, string> = {
  blocked: "Bloqueado", "review-required": "Revisão necessária", "no-static-indicators": "Sem indicadores estáticos",
  suspicious: "Indicadores para revisão", clean: "Varredura concluída sem detecções", infected: "Assinatura de malware detectada", error: "Falha na varredura", disabled: "Scanner indisponível"
};

/** Render server-provided audit data as text. React escapes all untrusted values. */
export function AuditReport({ report }: { report: unknown }) {
  const data = record(report);
  const antivirus = record(data.antivirus);
  const findings = Array.isArray(data.findings) ? data.findings.map(record) : [];
  const status = String(data.audit_status ?? data.status ?? "");
  const avStatus = String(antivirus.status ?? "");
  return <section className={styles.report} aria-label="Relatório de auditoria">
    <h3>Relatório de auditoria</h3>
    {status && <p><strong>Triagem estática</strong> · {labels[status] ?? status}</p>}
    {avStatus && <p><strong>Antivírus</strong> · {labels[avStatus] ?? avStatus}
      {antivirus.engine ? ` · ${String(antivirus.engine)}` : ""}</p>}
    {antivirus.note ? <p>{String(antivirus.note)}</p> : null}
    {findings.length ? <ul>{findings.map((finding, index) => <li key={index}>
      <strong>{String(finding.code ?? "Achado")}</strong>
      <p>{String(finding.file ?? "")}{Number(finding.line) > 0 ? ` · linha ${String(finding.line)}` : ""}</p>
      <p>{String(finding.message ?? "")}</p>
      {finding.why ? <p><strong>Risco</strong> · {String(finding.why)}</p> : null}
      {finding.fix ? <p><strong>Correção sugerida</strong> · {String(finding.fix)}</p> : null}
    </li>)}</ul> : <p>Nenhum achado informado.</p>}
    {data.disclaimer ? <p>{String(data.disclaimer)}</p> : null}
    <details><summary>JSON completo</summary><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",maxHeight:400,overflow:"auto"}}>{JSON.stringify(report,null,2)}</pre></details>
  </section>;
}
