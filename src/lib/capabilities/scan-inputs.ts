import type { PackageFile } from "./converter";
import { inspectRbxmx } from "./rbxmx-inspection";

export type ScanInput = { content: Buffer; originalIndex: number };

/** Include decoded Luau sources so XML entities and CDATA cannot hide signatures. */
export function prepareScanInputs(files: PackageFile[]): ScanInput[] {
  const inputs: ScanInput[] = [];
  let bytes = 0;
  function add(content: Buffer, originalIndex: number) {
    bytes += content.length;
    if (inputs.length >= 256 || bytes > 8_000_000 || content.length > 2_000_000)
      throw new Error("SCAN_INPUT_LIMIT");
    inputs.push({ content, originalIndex });
  }
  files.forEach((file, index) => {
    const content = Buffer.from(file.content, file.encoding === "base64" ? "base64" : "utf8");
    add(content, index);
    if (/\.rbxmx$/i.test(file.path)) {
      const xml = new TextDecoder("utf-8", { fatal: true }).decode(content);
      inspectRbxmx(xml, source => add(Buffer.from(source, "utf8"), index));
    }
  });
  return inputs;
}

export type SignatureClass = "malware" | "review" | "incomplete";
export function classifyClamSignature(signature: string): SignatureClass {
  if (/^(?:Heuristics\.(?:Limits|Encrypted)|.*(?:ScanLimit|Exceeded))/i.test(signature)) return "incomplete";
  // Unknown and heuristic signature families require review. Only named malware
  // families are reported as malware detections.
  if (/^(?:(?:Win(?:32|64)?|Linux|Unix|Mac(?:OS)?|Android|JS|PHP|Python|Perl)\.)?(?:Trojan|Backdoor|Worm|Virus|Ransom(?:ware)?|Malware)(?:[._-]|$)/i.test(signature))
    return "malware";
  return "review";
}
export type ScanSignal = { originalIndex: number; engine: "clamav" | "yara"; signature: string; kind: "malware" | "review" };
