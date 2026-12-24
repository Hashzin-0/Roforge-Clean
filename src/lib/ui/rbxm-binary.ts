/**
 * RBXM version-zero binary writer for the RBXMX model already produced by Roforge.
 * Uses uncompressed INST/PROP/PRNT chunks and rejects unknown XML value types;
 * never changes a file extension to masquerade as another format.
 * Spec: https://dom.rojo.space/binary.html
 */
type Entry = { id: number; parent: number; className: string; props: Map<string, Element> };
const encoder = new TextEncoder();
const bytes = (...values: number[]) => Uint8Array.from(values);
function concat(parts: Uint8Array[]): Uint8Array {
  const result = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let offset = 0;
  for (const part of parts) { result.set(part, offset); offset += part.length; }
  return result;
}
function u16(value: number): Uint8Array { return bytes(value & 255, (value >>> 8) & 255); }
function u32(value: number): Uint8Array { return bytes(value & 255, (value >>> 8) & 255, (value >>> 16) & 255, (value >>> 24) & 255); }
function f32(value: number): Uint8Array {
  const buffer = new ArrayBuffer(4);
  new DataView(buffer).setFloat32(0, value, true);
  return new Uint8Array(buffer);
}
function word(value: string): Uint8Array { const data = encoder.encode(value); return concat([u32(data.length), data]); }
function floatWord(value: number): Uint8Array {
  const bits = new DataView(f32(value).buffer).getUint32(0, true);
  const rotated = ((bits << 1) | (bits >>> 31)) >>> 0;
  return bytes(rotated >>> 24, rotated >>> 16, rotated >>> 8, rotated);
}
function intWord(value: number): Uint8Array {
  const transformed = ((value << 1) ^ (value >> 31)) >>> 0;
  return bytes(transformed >>> 24, transformed >>> 16, transformed >>> 8, transformed);
}
function interleave(values: Uint8Array[]): Uint8Array {
  if (!values.length) return new Uint8Array(0);
  const size = values[0].length;
  const result = new Uint8Array(values.length * size);
  for (let b = 0; b < size; b++) for (let i = 0; i < values.length; i++) result[b * values.length + i] = values[i][b];
  return result;
}
function references(ids: number[]): Uint8Array {
  let last = 0;
  return interleave(ids.map(id => { const delta = id - last; last = id; return intWord(delta); }));
}
function chunk(tag: string, data: Uint8Array): Uint8Array {
  return concat([encoder.encode(tag), u32(0), u32(data.length), u32(0), data]);
}
function descendants(element: Element): Element[] { return Array.from(element.children); }
function child(element: Element, tag: string): Element | undefined { return descendants(element).find(item => item.tagName === tag); }
function value(element: Element, tag: string): number {
  return Number(child(element, tag)?.textContent ?? 0);
}
function numberList(element: Element): number[] { return (element.textContent ?? "").trim().split(/\s+/).filter(Boolean).map(Number); }
function propertyType(element: Element): number {
  switch (element.tagName) {
    case "string": case "ProtectedString": case "BinaryString": case "Content": return 0x01;
    case "bool": return 0x02;
    case "int": return 0x03;
    case "float": return 0x04;
    case "double": return 0x05;
    case "UDim": return 0x06;
    case "UDim2": return 0x07;
    case "Color3": return 0x0c;
    case "Vector2": return 0x0d;
    case "Vector3": return 0x0e;
    case "CoordinateFrame": return 0x10;
    case "token": return 0x12;
    case "NumberSequence": return 0x15;
    case "ColorSequence": return 0x16;
    case "Rect2D": return 0x18;
    default: throw new Error("RBXM binário ainda não suporta a propriedade " + element.getAttribute("name") + " (" + element.tagName + "). Use RBXMX para preservar todas as propriedades.");
  }
}
function encodeValues(type: number, elements: Element[]): Uint8Array {
  const floats = (get: (e: Element) => number) => interleave(elements.map(e => floatWord(get(e))));
  const ints = (get: (e: Element) => number) => interleave(elements.map(e => intWord(Math.round(get(e)))));
  const numbers = (tag: string) => floats(e => value(e, tag));
  switch (type) {
    case 0x01: return concat(elements.map(e => word(e.tagName === "Content"
      ? child(e, "url")?.textContent ?? "" : e.textContent ?? "")));
    case 0x02: return bytes(...elements.map(e => e.textContent?.trim() === "true" ? 1 : 0));
    case 0x03: return ints(e => Number(e.textContent));
    case 0x04: return floats(e => Number(e.textContent));
    case 0x05: return concat(elements.map(e => {
      const buffer = new ArrayBuffer(8); new DataView(buffer).setFloat64(0, Number(e.textContent), true); return new Uint8Array(buffer);
    }));
    case 0x06: return concat([numbers("S"), ints(e => value(e, "O"))]);
    case 0x07: return concat([numbers("XS"), numbers("YS"), ints(e => value(e, "XO")), ints(e => value(e, "YO"))]);
    case 0x0c: return concat([numbers("R"), numbers("G"), numbers("B")]);
    case 0x0d: return concat([numbers("X"), numbers("Y")]);
    case 0x0e: return concat([numbers("X"), numbers("Y"), numbers("Z")]);
    case 0x10: return concat([
      ...elements.map(e => concat([
        bytes(0),
        ...["R00", "R01", "R02", "R10", "R11", "R12", "R20", "R21", "R22"].map((name, i) =>
          f32(child(e, name) ? value(e, name) : i % 4 === 0 ? 1 : 0))
      ])),
      numbers("X"), numbers("Y"), numbers("Z")
    ]);
    case 0x12: return interleave(elements.map(e => {
      const n = Number(e.textContent) >>> 0;
      return bytes(n >>> 24, n >>> 16, n >>> 8, n);
    }));
    case 0x15: return concat(elements.map(e => {
      const points = numberList(e); if (points.length % 3) throw new Error("NumberSequence inválida.");
      return concat([u32(points.length / 3), ...points.map(f32)]);
    }));
    case 0x16: return concat(elements.map(e => {
      const points = numberList(e); if (points.length % 5) throw new Error("ColorSequence inválida.");
      return concat([u32(points.length / 5), ...points.map(f32)]);
    }));
    case 0x18: return concat(["min", "max"].flatMap(position => ["X", "Y"].map(axis =>
      floats(e => value(child(e, position) ?? e, axis)))));
    default: throw new Error("Tipo de dado não implementado no RBXM: " + type);
  }
}
export function exportRbxmBinary(xml: string): Uint8Array {
  const document = new DOMParser().parseFromString(xml, "application/xml");
  if (document.querySelector("parsererror")) throw new Error("O pacote RBXMX de origem não é um XML válido.");
  const roots = descendants(document.documentElement).filter(item => item.tagName === "Item");
  if (!roots.length) throw new Error("Nenhuma instância Roblox encontrada para exportar.");
  const entries: Entry[] = [];
  const visit = (element: Element, parent: number) => {
    const id = entries.length;
    const properties = child(element, "Properties");
    const props = new Map((properties ? descendants(properties) : []).map(p => [p.getAttribute("name") ?? "", p] as const));
    entries.push({ id, parent, className: element.getAttribute("class") ?? "", props });
    for (const descendant of descendants(element).filter(node => node.tagName === "Item")) visit(descendant, id);
  };
  for (const root of roots) visit(root, -1);
  // Separate same-class instances with different property signatures. Binary PROP
  // arrays always apply to every instance in the corresponding INST chunk.
  const groups = new Map<string, Entry[]>();
  for (const entry of entries) {
    const key = entry.className + "\0" + [...entry.props].map(([name, prop]) => name + ":" + prop.tagName).sort().join("|");
    const group = groups.get(key) ?? []; group.push(entry); groups.set(key, group);
  }
  const output: Uint8Array[] = [];
  const header = concat([encoder.encode("<roblox!"), bytes(0x89, 0xff, 0x0d, 0x0a, 0x1a, 0x0a),
    u16(0), u32(groups.size), u32(entries.length), new Uint8Array(8)]);
  output.push(header);
  output.push(chunk("META", concat([u32(1), word("ExplicitAutoJoints"), word("true")])));
  let classId = 0;
  for (const group of groups.values()) {
    const first = group[0];
    output.push(chunk("INST", concat([u32(classId), word(first.className), bytes(0), u32(group.length),
      references(group.map(entry => entry.id))])));
    for (const [name, template] of first.props) {
      const type = propertyType(template);
      const values = group.map(entry => entry.props.get(name)!);
      output.push(chunk("PROP", concat([u32(classId), word(name), bytes(type), encodeValues(type, values)])));
    }
    classId++;
  }
  const postOrder: Entry[] = [];
  const addAfterChildren = (entry: Entry) => {
    for (const next of entries.filter(candidate => candidate.parent === entry.id)) addAfterChildren(next);
    postOrder.push(entry);
  };
  for (const entry of entries.filter(item => item.parent === -1)) addAfterChildren(entry);
  output.push(chunk("PRNT", concat([bytes(0), u32(postOrder.length),
    references(postOrder.map(item => item.id)), references(postOrder.map(item => item.parent))])));
  output.push(chunk("END\0", encoder.encode("</roblox>")));
  return concat(output);
}
