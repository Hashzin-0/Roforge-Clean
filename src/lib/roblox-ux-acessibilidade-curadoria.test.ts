import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-roblox-ux-acessibilidade-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const namePattern = /^(?:(?:modelo|detalhado|reduzido)\.rbxmx|teste-de-ux\.json|CREDITOS\.txt|LEIA-ME\.txt|LICENSE\.txt)$/;

function unpack(data: Buffer) {
  let at = 0;
  const members = new Map<string, Buffer>();
  while (at + 30 <= data.length && data.readUInt32LE(at) === 0x04034b50) {
    expect(data.readUInt16LE(at + 6) & 9).toBe(0);
    expect(data.readUInt16LE(at + 8)).toBe(8);
    const packed = data.readUInt32LE(at + 18);
    const bytes = data.readUInt32LE(at + 22);
    const nameLen = data.readUInt16LE(at + 26);
    const body = at + 30 + nameLen + data.readUInt16LE(at + 28);
    expect(body + packed).toBeLessThanOrEqual(data.length);
    const name = data.toString("ascii", at + 30, at + 30 + nameLen);
    expect(name).toMatch(namePattern);
    const value = inflateRawSync(data.subarray(body, body + packed), { maxOutputLength: 96_000 });
    expect(value).toHaveLength(bytes);
    expect(members.has(name)).toBe(false);
    members.set(name, value);
    at = body + packed;
  }
  expect(data.readUInt32LE(at)).toBe(0x02014b50);
  return members;
}

function inspect(xml: string) {
  expect(xml).not.toMatch(/rbxasset|https?:\/\/|Script|BinaryString|ProtectedString|RemoteEvent|SourceAssetId|<url>/i);
  const classes: Record<string, number> = {};
  const nodes = new Map<string, { key: string; focusable: boolean }>();
  const usedNames = new Set<string>();
  const joins: Array<{ from: string; side: string; target: string }> = [];
  const parts = xml.matchAll(/<Item class="([^"]+)" referent="(RBX[0-9A-F]+)">\s*<Properties>([\s\S]*?)<\/Properties>/g);
  for (const [, type, ref, props] of parts) {
    classes[type] = (classes[type] ?? 0) + 1;
    const name = props.match(/<string name="Name">([^<]+)<\/string>/)?.[1];
    expect(name).toBeTruthy();
    if (!name) throw new Error("Instância sem nome");
    if (type !== "UICorner") {
      expect(usedNames.has(name)).toBe(false);
      usedNames.add(name);
    }
    expect(nodes.has(ref)).toBe(false);
    nodes.set(ref, { key: name, focusable: type === "TextButton" && props.includes('<bool name="Selectable">true</bool>') });
    for (const [, side, target] of props.matchAll(/<Ref name="NextSelection(Up|Down|Left|Right)">(RBX[0-9A-F]+)<\/Ref>/g)) {
      joins.push({ from: ref, side, target });
    }
  }
  expect(classes.ScreenGui).toBe(1);
  expect(Object.keys(classes).every((k) => ["ScreenGui", "Frame", "TextLabel", "TextButton", "UICorner"].includes(k))).toBe(true);
  const edges: Record<string, Record<string, string>> = {};
  for (const j of joins) {
    const from = nodes.get(j.from);
    const to = nodes.get(j.target);
    if (!from?.focusable || !to?.focusable || j.from === j.target) throw new Error("Referência de foco inválida");
    (edges[from.key] ??= {})[j.side] = to.key;
  }
  const text = [...xml.matchAll(/<string name="Text">([^<]+)<\/string>/g)].map((m) => m[1]);
  return { classes, links: joins.length, text, edges };
}

it("conta 4 famílias de UX diferentes e só 5 ScreenGui estáticos", () => {
  expect(batch).toHaveLength(4);
  expect(new Set(batch.map((r) => r.sourceGitBlob)).size).toBe(4);
  expect(batch.flatMap((r) => Object.keys(r.modelMembers))).toHaveLength(5);
  expect(new Set(batch.flatMap((r) => Object.entries(r.membersSha256).filter(([name]) => name.endsWith(".rbxmx")).map(([, value]) => value))).size).toBe(5);
});

for (const row of batch) {
  it("serve os modelos, a tarefa de verificação e a origem: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["ux"]);
    expect(entry?.license).toBe("MIT");
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.previewUrl).toBe(row.preview);
    expect(entry?.downloadUrl).toBe(row.file);
    const preview = await readFile("public" + row.preview);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(digest(preview)).toBe(row.previewSha256);
    const path = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const response = await assetDownload(new NextRequest(path), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await response.arrayBuffer());
    expect(zip).toHaveLength(row.bytes);
    expect(digest(zip)).toBe(row.sha256);
    const members = unpack(zip);
    expect([...members.keys()].sort()).toEqual(Object.keys(row.membersSha256).sort());
    for (const [key, hash] of Object.entries(row.membersSha256)) {
      const data = members.get(key);
      if (!data) throw new Error("Arquivo ausente: " + key);
      expect(digest(data)).toBe(hash);
    }
    expect(members.get("LICENSE.txt")?.toString("utf8")).toContain(row.author);
    expect(members.get("CREDITOS.txt")?.toString("utf8")).toContain(row.sourceUrl);
    const fixture = JSON.parse(members.get("teste-de-ux.json")?.toString("utf8") ?? "{}");
    expect(fixture.reference).toBe(row.sourceUrl);
    expect(fixture.configuration.effectsWired).toBe(false);
    const inspected: Record<string, ReturnType<typeof inspect>> = {};
    for (const [name, expected] of Object.entries(row.modelMembers)) {
      if (!expected) continue;
      const data = members.get(name)?.toString("utf8");
      if (!data) throw new Error("Modelo ausente");
      inspected[name] = inspect(data);
      expect(inspected[name].classes).toEqual(expected.classes);
      expect(inspected[name].links).toBe(expected.links);
    }
    if (row.key === "hierarquia-sem-ornamentos") {
      expect(inspected["detalhado.rbxmx"].text).toEqual(inspected["reduzido.rbxmx"].text);
      expect(inspected["detalhado.rbxmx"].classes.Frame - inspected["reduzido.rbxmx"].classes.Frame).toBe(7);
    }
    if (row.key === "modo-manter-alternar") {
      expect(inspected["modelo.rbxmx"].classes.TextButton).toBe(6);
      expect(fixture.configuration.modePerAction).toEqual({ Correr: "Manter", Mirar: "Alternar", Interagir: "Manter" });
    }
    if (row.key === "retomada-de-progresso") {
      expect(inspected["modelo.rbxmx"].text).toContain("Acenda o sinal da torre");
      expect(inspected["modelo.rbxmx"].text).toContain("CONCLUÍDO ANTERIORMENTE");
      expect(fixture.configuration.hasLiveSave).toBe(false);
    }
    if (row.key === "foco-direcional-em-grade") {
      const model = members.get("modelo.rbxmx")?.toString("utf8") ?? "";
      expect(model).toContain('<bool name="SelectionGroup">true</bool>');
      expect(model.match(/<token name="SelectionBehavior(?:Up|Down|Left|Right)">1<\/token>/g)).toHaveLength(4);
      const edges = inspected["modelo.rbxmx"].edges;
      expect(edges).toEqual(fixture.configuration.focusGraph);
      for (const start of Object.keys(edges)) {
        const visits = new Set([start]);
        const queue = [start];
        for (const item of queue) {
          for (const next of Object.values(edges[item])) {
            if (!visits.has(next)) {
              visits.add(next);
              queue.push(next);
            }
          }
        }
        expect(visits.size).toBe(5);
      }
    }
  });
}
