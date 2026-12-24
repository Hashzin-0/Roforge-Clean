import { createHash } from "node:crypto";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import { SaxesParser } from "saxes";
import batch from "../../assets/curadoria-r15-estudos-gestos-civis-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
function unzip(data: Buffer) {
  const out = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 30 <= data.length && data.readUInt32LE(offset) === 0x04034b50) {
    expect(data.readUInt16LE(offset + 6) & 9).toBe(0);
    expect(data.readUInt16LE(offset + 8)).toBe(8);
    const length = data.readUInt16LE(offset + 26), size = data.readUInt32LE(offset + 18);
    const start = offset + 30 + length + data.readUInt16LE(offset + 28);
    const name = data.toString("ascii", offset + 30, offset + 30 + length);
    expect(name).toMatch(/^(?:animacao\.rbxmx|manifesto\.json|LICENSE\.txt|LEIA-ME\.txt|CREDITOS\.txt)$/);
    expect(out.has(name)).toBe(false);
    expect(start + size).toBeLessThanOrEqual(data.length);
    const bytes = inflateRawSync(data.subarray(start, start + size), { maxOutputLength: 150_000 });
    expect(bytes).toHaveLength(data.readUInt32LE(offset + 22));
    out.set(name, bytes);
    offset = start + size;
  }
  expect(data.readUInt32LE(offset)).toBe(0x02014b50);
  return out;
}
type Node = { tag: string; attrs: Record<string, string>; children: Node[]; text: string };

function tree(data: Buffer) {
  const doc: Node = { tag: "doc", attrs: {}, children: [], text: "" };
  const stack = [doc];
  const parser = new SaxesParser();
  parser.on("doctype", () => { throw new Error("DTD não autorizado"); });
  parser.on("opentag", (tag) => {
    const row: Node = { tag: tag.name, attrs: tag.attributes, children: [], text: "" };
    stack.at(-1)!.children.push(row);
    stack.push(row);
  });
  parser.on("text", (text) => { stack.at(-1)!.text += text; });
  parser.on("closetag", () => { stack.pop(); });
  parser.write(data.toString("utf8")).close();
  expect(stack).toEqual([doc]);
  return doc.children[0];
}

function prop(row: Node, name: string) {
  return row.children.find(t => t.tag === "Properties")!.children.find(t => t.attrs.name === name)!;
}
function klass(row: Node, token: string) {
  return row.children.filter(t => t.tag === "Item" && t.attrs.class === token);
}

it("três clipes R15 civis, não três formatos de um único gesto", () => {
  expect(batch).toHaveLength(3);
  expect(new Set(batch.map(r => r.originalKeyframeSha256)).size).toBe(3);
  expect(batch.every(r => r.rig === "R15" && r.assetId === null && !r.studioTested && r.comparedR15 > 10)).toBe(true);
});

for (const clip of batch) {
  it("entrega matriz, árvore de poses e marcador R15: " + clip.slug, async () => {
    expect(await getAssetEntry(clip.slug)).toMatchObject({ categories: ["r15", "animations"], license: "CC0-1.0", origin: "own", format: "ZIP", downloadUrl: clip.file });
    const response = await assetDownload(new NextRequest("https://example.test/api/v3.5/assets/" + clip.slug + "/download"), clip.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-type")).toBe("application/zip");
    const data = Buffer.from(await response.arrayBuffer());
    expect(data).toHaveLength(clip.bytes);
    expect(sha(data)).toBe(clip.sha256);
    const zip = unzip(data);
    for (const [name, hash] of Object.entries(clip.membersSha256)) expect(sha(zip.get(name)!)).toBe(hash);
    expect(zip.get("LICENSE.txt")?.toString()).toContain("CC0 1.0 Universal");
    expect(zip.get("CREDITOS.txt")?.toString()).toContain("assistida por IA");
    const xml = zip.get("animacao.rbxmx")!;
    expect(sha(xml)).toBe(clip.originalKeyframeSha256);
    expect([...xml.toString().matchAll(/<Item class="([^"]+)"/g)].every(m => ["KeyframeSequence", "Keyframe", "KeyframeMarker", "Pose"].includes(m[1]))).toBe(true);
    const root = tree(xml);
    expect(root.tag).toBe("roblox");
    expect(klass(root, "KeyframeSequence")).toHaveLength(1);
    const seq = klass(root, "KeyframeSequence")[0];
    expect(prop(seq, "Loop").text).toBe("false");
    expect(prop(seq, "Priority").text).toBe("2");
    expect(Number(prop(seq, "AuthoredHipHeight").text)).toBe(1.35);
    const keys = klass(seq, "Keyframe");
    expect(keys.map(r => Number(prop(r, "Time").text))).toEqual(clip.times);
    expect(clip.times.at(-1)).toBe(clip.duration);
    const observed: {name: string; value: string; time: number}[] = [];
    const names = new Set();
    for (const k of keys) {
      for (const mark of klass(k, "KeyframeMarker")) {
        observed.push({name: prop(mark, "Name").text, value: prop(mark, "Value").text, time: Number(prop(k, "Time").text)});
      }
      const frame = new Map();
      function pose(po: Node, parent: string | null) {
        const name = prop(po, "Name").text;
        expect(frame.has(name)).toBe(false);
        frame.set(name, parent);
        const columns = new Map(prop(po, "CFrame").children.map(x => [x.tag, Number(x.text)]));
        expect([columns.get("X"), columns.get("Y"), columns.get("Z")]).toEqual([0, 0, 0]);
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            const dot = [0, 1, 2].reduce((v, k) => v + columns.get("R" + i + k)! * columns.get("R" + j + k)!, 0);
            expect(dot).toBeCloseTo(Number(i === j), 7);
          }
        }
        if ([0, 1, 2].some(i => Math.abs(columns.get("R" + i + i)! - 1) > 0.00005)) names.add(name);
        for (const child of klass(po, "Pose")) pose(child, name);
      }
      expect(klass(k, "Pose")).toHaveLength(1);
      pose(klass(k, "Pose")[0], null);
      expect(frame).toEqual(new Map(clip.poseHierarchy.map(row => [row.pose, row.parent])));
    }
    expect(observed).toEqual(clip.markers);
    expect([...names].sort()).toEqual(clip.activeChannels);
  });
}
