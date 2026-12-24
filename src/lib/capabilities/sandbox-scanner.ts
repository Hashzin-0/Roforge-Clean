import { Sandbox } from "@vercel/sandbox";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { PackageFile } from "./converter";
import { classifyClamSignature, prepareScanInputs, type ScanSignal } from "./scan-inputs";

export type SandboxScan = {
  status: "clean" | "infected" | "suspicious" | "unavailable" | "error";
  detectedFiles: number[];
  signals?: ScanSignal[];
  reason?: "capacity" | "not-configured" | "scanner-error";
};
let activeScans = 0;
const MAX_ACTIVE_SCANS = 2;
const PREFIX = "/vercel/sandbox/quarantine";
const failure = (): SandboxScan => ({ status: "error", detectedFiles: [], reason: "scanner-error" });

function parseSignals(output: string, engine: "clamav" | "yara", indices: number[]): ScanSignal[] {
  if (output.length > 65_536) throw new Error("SCAN_OUTPUT_LIMIT");
  const signals: ScanSignal[] = [];
  for (const line of output.split(/\r?\n/).filter(Boolean)) {
    const match = engine === "clamav"
      ? line.match(/\/quarantine\/(\d{3}): ([A-Za-z0-9_.-]{1,160}) FOUND\s*$/)
      : line.match(/^([A-Za-z0-9_]{1,160}) \/[^\r\n]*\/quarantine\/(\d{3})\s*$/);
    if (!match) throw new Error("SCAN_OUTPUT_INVALID");
    const index = Number(engine === "clamav" ? match[1] : match[2]);
    const signature = engine === "clamav" ? match[2] : match[1];
    if (index >= indices.length) throw new Error("SCAN_OUTPUT_INVALID");
    const classification = engine === "clamav" ? classifyClamSignature(signature) : "review";
    if (classification === "incomplete") throw new Error("SCAN_INCOMPLETE");
    signals.push({ originalIndex: indices[index], engine, signature, kind: classification });
  }
  return signals;
}

/** Only scanner binaries run. Uploaded content is written as inert data in a network-denied VM. */
export async function scanInSandbox(files: PackageFile[]): Promise<SandboxScan> {
  const snapshotId = process.env.ROFORGE_SANDBOX_SNAPSHOT_ID?.trim();
  if (!snapshotId) return { status: "unavailable", detectedFiles: [], reason: "not-configured" };
  if (activeScans >= MAX_ACTIVE_SCANS) return { status: "unavailable", detectedFiles: [], reason: "capacity" };
  activeScans++;
  let sandbox: Sandbox | undefined;
  try {
    const inputs = prepareScanInputs(files);
    sandbox = await Sandbox.create({ source: { type: "snapshot", snapshotId }, networkPolicy: "deny-all", persistent: false, timeout: 60_000 });
    const dir = await sandbox.runCommand({ cmd: "mkdir", args: ["-p", PREFIX] });
    if (dir.exitCode !== 0) return failure();
    const rules = await readFile(join(process.cwd(), "security/yara/roforge.yar"));
    await sandbox.writeFiles([{ path: "/vercel/sandbox/roforge-audit.yar", content: rules }, ...inputs.map((file, index) => ({
      path: PREFIX + "/" + String(index).padStart(3, "0"), content: file.content
    }))]);
    const clam = await sandbox.runCommand({ cmd: "clamscan", args: [
      "--recursive", "--no-summary", "--infected", "--max-filesize=2M",
      "--max-scansize=8M", "--max-recursion=4", "--max-files=200", "--alert-exceeds-max=yes", PREFIX
    ] });
    if (clam.exitCode !== 0 && clam.exitCode !== 1) return failure();
    const clamOutput = await clam.stdout();
    const yara = await sandbox.runCommand({ cmd: "yara", args: ["-r", "/vercel/sandbox/roforge-audit.yar", PREFIX] });
    if (yara.exitCode !== 0) return failure();
    const yaraOutput = await yara.stdout();
    const indices = inputs.map(input => input.originalIndex);
    const signals = [...parseSignals(clamOutput, "clamav", indices), ...parseSignals(yaraOutput, "yara", indices)];
    if ((clam.exitCode === 1) !== signals.some(signal => signal.engine === "clamav")) return failure();
    const malware = signals.filter(signal => signal.kind === "malware");
    return {
      status: malware.length ? "infected" : signals.length ? "suspicious" : "clean",
      detectedFiles: [...new Set(malware.map(signal => signal.originalIndex))],
      ...(signals.length ? { signals } : {})
    };
  } catch {
    return failure();
  } finally {
    if (sandbox) { try { await sandbox.stop(); } catch { /* The sandbox TTL still applies. */ } }
    activeScans--;
  }
}
