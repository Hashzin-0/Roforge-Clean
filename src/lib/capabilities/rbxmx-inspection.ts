import { SaxesParser } from "saxes";

export type InspectedLine = { text: string; line: number };
const MAX_DEPTH = 80;
const MAX_ELEMENTS = 30_000;
const MAX_TEXT = 1_000_000;
function decodeBase64(value: string): Buffer {
  const compact = value.replace(/\s/g, "");
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(compact))
    throw new Error("RBXMX_INVALID_BASE64");
  const bytes = Buffer.from(compact, "base64");
  if (bytes.toString("base64") !== compact) throw new Error("RBXMX_INVALID_BASE64");
  return bytes;
}

// Support the string-only subset of Roblox's serialized attributes. Unknown types stay blocked.
function attributeStrings(value: string): string[] {
  const bytes = decodeBase64(value);
  let offset = 0;
  const readLength = () => {
    if (offset + 4 > bytes.length) throw new Error("RBXMX_INVALID_ATTRIBUTES");
    const length = bytes.readUInt32LE(offset);
    offset += 4;
    return length;
  };
  const readString = () => {
    const length = readLength();
    if (length > 8192 || offset + length > bytes.length) throw new Error("RBXMX_INVALID_ATTRIBUTES");
    const result = new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(offset, offset + length));
    offset += length;
    return result;
  };
  const count = readLength();
  if (count > 1024) throw new Error("RBXMX_COMPLEXITY_LIMIT");
  const strings: string[] = [];
  for (let i = 0; i < count; i++) {
    strings.push(readString());
    if (offset >= bytes.length || bytes[offset++] !== 2) throw new Error("RBXMX_UNSUPPORTED_ATTRIBUTE");
    strings.push(readString());
  }
  if (offset !== bytes.length) throw new Error("RBXMX_INVALID_ATTRIBUTES");
  return strings;
}

/** Read Roblox XML as data only. No entity expansion, script execution or file access. */
export function inspectRbxmx(content: string, onSource?: (source: string) => void): InspectedLine[] {
  if (Buffer.byteLength(content, "utf8") > MAX_TEXT) throw new Error("RBXMX_SIZE_LIMIT");
  const parser = new SaxesParser({ xmlns: false });
  const stack: { name: string; line: number; text: string; script: boolean; source: boolean; property?: string; hash?: string }[] = [];
  const lines: InspectedLine[] = [];
  const sharedReferences = new Set<string>(), emptySharedValues = new Set<string>();
  let elements = 0, textBytes = 0, items = 0, rootSeen = false;
  function addText(text: string) {
    textBytes += Buffer.byteLength(text, "utf8");
    if (textBytes > MAX_TEXT) throw new Error("RBXMX_SIZE_LIMIT");
    const current = stack.at(-1);
    if (current) current.text += text;
    else if (text.trim()) throw new Error("RBXMX_INVALID_XML");
  }
  parser.on("doctype", () => { throw new Error("RBXMX_DTD_FORBIDDEN"); });
  parser.on("processinginstruction", () => { throw new Error("RBXMX_PI_FORBIDDEN"); });
  parser.on("error", () => { throw new Error("RBXMX_INVALID_XML"); });
  parser.on("opentag", tag => {
    if (++elements > MAX_ELEMENTS || stack.length >= MAX_DEPTH) throw new Error("RBXMX_COMPLEXITY_LIMIT");
    if (!stack.length) {
      if (rootSeen || tag.name !== "roblox" || tag.attributes.version !== "4") throw new Error("RBXMX_INVALID_ROOT");
      rootSeen = true;
    }
    if (tag.name === "Item") {
      if (!tag.attributes.class) throw new Error("RBXMX_INVALID_ITEM");
      items++;
    }
    const script = tag.name === "Item" && ["Script", "LocalScript", "ModuleScript"].includes(tag.attributes.class);
    const source = tag.name === "ProtectedString" && tag.attributes.name === "Source";
    if (source && !stack.some(node => node.script)) throw new Error("RBXMX_INVALID_SOURCE");
    for (const value of Object.values(tag.attributes)) {
      if (value.length > 8192) throw new Error("RBXMX_COMPLEXITY_LIMIT");
      for (const part of value.split(/\r?\n/)) lines.push({ text: part, line: parser.line });
    }
    stack.push({ name: tag.name, line: parser.line, text: "", script, source, property: tag.attributes.name, hash: tag.attributes.md5 });
  });
  parser.on("text", addText);
  parser.on("cdata", addText);
  parser.on("closetag", () => {
    const node = stack.pop();
    if (!node) throw new Error("RBXMX_INVALID_XML");
    if (node.name === "BinaryString" && node.text.trim()) {
      if (node.property !== "AttributesSerialize") throw new Error("RBXMX_OPAQUE_CONTENT");
      for (const value of attributeStrings(node.text))
        value.split(/\r?\n/).forEach(text => lines.push({ text, line: node.line }));
      return;
    }
    if (node.name === "SharedString") {
      if (node.hash !== undefined) {
        if (node.text.trim() || decodeBase64(node.hash).length !== 16) throw new Error("RBXMX_OPAQUE_CONTENT");
        emptySharedValues.add(node.hash);
      } else {
        const hash = node.text.trim();
        if (decodeBase64(hash).length !== 16) throw new Error("RBXMX_INVALID_SHARED_STRING");
        sharedReferences.add(hash);
      }
      return;
    }
    if (node.text.trim()) {
      if (node.source) onSource?.(node.text);
      if (stack.length && node.name !== "ProtectedString" && node.name !== "string" &&
          node.name !== "Content" && node.name !== "url" && node.text.length > 8192)
        throw new Error("RBXMX_COMPLEXITY_LIMIT");
      node.text.split(/\r?\n/).forEach((text, index) => lines.push({ text, line: node.line + index }));
    }
  });
  parser.write(content).close();
  if (!rootSeen || !items || stack.length) throw new Error("RBXMX_INVALID_ROOT");
  if ([...sharedReferences].some(hash => !emptySharedValues.has(hash))) throw new Error("RBXMX_OPAQUE_CONTENT");
  return lines;
}
