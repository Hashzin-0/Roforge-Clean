import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import batch from "../../assets/curadoria-roblox-ux-escolhas-feedback-20261222.json";
import { getAssetEntry } from "./resource-catalog";
import { assetDownload } from "./server/catalog-domain-api";

const sha = (value: Buffer) => createHash("sha256").update(value).digest("hex");

function unpack(data: Buffer) {
  const map = new Map<string, Buffer>();
  let offset = 0;
  while (offset + 30 <= data.length && data.readUInt32LE(offset) === 0x04034b50) {
    expect(data.readUInt16LE(offset + 6) & 9).toBe(0);
    expect(data.readUInt16LE(offset + 8)).toBe(8);
    const packed = data.readUInt32LE(offset + 18);
    const bytes = data.readUInt32LE(offset + 22);
    const names = data.readUInt16LE(offset + 26);
    const content = offset + 30 + names + data.readUInt16LE(offset + 28);
    expect(content + packed).toBeLessThanOrEqual(data.length);
    const name = data.toString("ascii", offset + 30, offset + 30 + names);
    expect(name).toMatch(/^(?:(?:erro|tentando|modelo)\.rbxmx|teste-de-ux\.json|LICENSE\.txt|CREDITOS\.txt|LEIA-ME\.txt)$/);
    const value = inflateRawSync(data.subarray(content, content + packed), { maxOutputLength: 64_000 });
    expect(value).toHaveLength(bytes);
    expect(map.has(name)).toBe(false);
    map.set(name, value);
    offset = content + packed;
  }
  expect(data.readUInt32LE(offset)).toBe(0x02014b50);
  return map;
}

function inspect(xml: string) {
  expect(xml).not.toMatch(/rbxasset|https?:\/\/|Script|ProtectedString|BinaryString|SourceAssetId|RemoteEvent|<url>/i);
  const classes: Record<string, number> = {};
  const propsByName: Record<string, string> = {};
  const available = new Set<string>();
  const refs: string[] = [];
  for (const [, cls, referent, props] of xml.matchAll(/<Item class="([^"]+)" referent="(RBX[0-9A-F]+)">\s*<Properties>([\s\S]*?)<\/Properties>/g)) {
    classes[cls] = (classes[cls] ?? 0) + 1;
    const name = props.match(/<string name="Name">([^<]+)<\/string>/)?.[1];
    if (!name) throw new Error("Instância sem nome");
    if (cls !== "UICorner") {
      expect(propsByName[name]).toBeUndefined();
      propsByName[name] = props;
    }
    if (cls === "TextButton" && props.includes('<bool name="Selectable">true</bool>')) {
      expect(props).toContain('<bool name="Interactable">true</bool>');
      available.add(referent);
    }
    for (const [, target] of props.matchAll(/<Ref name="NextSelection(?:Up|Down|Left|Right)">(RBX[0-9A-F]+)<\/Ref>/g)) refs.push(target);
  }
  expect(classes.ScreenGui).toBe(1);
  expect(Object.keys(classes).every((k) => ["ScreenGui", "Frame", "TextLabel", "TextButton", "UICorner"].includes(k))).toBe(true);
  expect(refs.every((r) => available.has(r))).toBe(true);
  return { propsByName, classes, links: refs.length };
}

it("conta quatro famílias de UX e agrupa os dois estados de nova tentativa", () => {
  expect(batch).toHaveLength(4);
  expect(new Set(batch.map((row) => row.sourceSha256)).size).toBe(4);
  expect(batch.flatMap((row) => Object.keys(row.modelMembers))).toHaveLength(5);
});

for (const row of batch) {
  it("serve o ZIP de UX nativa com o estado esperado: " + row.slug, async () => {
    const entry = await getAssetEntry(row.slug);
    expect(entry?.categories).toEqual(["ux"]);
    expect(entry?.license).toBe("MIT");
    expect(entry?.sourceUrl).toBe(row.sourceUrl);
    expect(entry?.previewUrl).toBe(row.preview);
    expect(entry?.downloadUrl).toBe(row.file);
    const preview = await readFile("public" + row.preview);
    expect(preview.toString("ascii", 8, 12)).toBe("WEBP");
    expect(sha(preview)).toBe(row.previewSha256);

    const route = "https://example.test/api/v3.5/assets/" + row.slug + "/download";
    const response = await assetDownload(new NextRequest(route), row.slug);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/zip");
    const zip = Buffer.from(await response.arrayBuffer());
    expect(zip).toHaveLength(row.bytes);
    expect(sha(zip)).toBe(row.sha256);
    const members = unpack(zip);
    expect([...members.keys()].sort()).toEqual(Object.keys(row.membersSha256).sort());
    for (const [name, checksum] of Object.entries(row.membersSha256)) {
      const data = members.get(name);
      if (!data) throw Error("Arquivo ausente: " + name);
      expect(sha(data)).toBe(checksum);
    }
    expect(members.get("LICENSE.txt")?.toString("utf8")).toContain(row.author);
    expect(members.get("CREDITOS.txt")?.toString("utf8")).toContain(row.sourceUrl);
    const ux = JSON.parse(members.get("teste-de-ux.json")?.toString("utf8") ?? "{}");
    expect(ux.expected.noGameLogic).toBe(true);
    expect(ux.reference).toBe(row.sourceUrl);
    const models: Record<string, ReturnType<typeof inspect>> = {};
    for (const [name, expected] of Object.entries(row.modelMembers)) {
      if (!expected) continue;
      const xml = members.get(name)?.toString("utf8");
      if (!xml) throw Error("Modelo ausente: " + name);
      models[name] = inspect(xml);
      expect(models[name].classes).toEqual(expected.classes);
      expect(models[name].links).toBe(expected.links);
    }
    if (row.key === "requisito-visivel") {
      const nodes = models["modelo.rbxmx"].propsByName;
      expect(nodes.RotaComRequisito).toContain('<bool name="Interactable">false</bool>');
      expect(nodes.RotaComRequisito).toContain('<bool name="Selectable">false</bool>');
      expect(nodes.RequisitoVisivel).toContain("obtenha a chave de manutenção");
    }
    if (row.key === "conclusao-confirmada") {
      const nodes = models["modelo.rbxmx"].propsByName;
      expect(nodes.Recompensa).toContain("Passe de acesso ao cais");
      expect(nodes.Fechar).toContain("Fechar conversa");
    }
    if (row.key === "recuperacao-sem-duplicar") {
      expect(models["erro.rbxmx"].propsByName.Reenviar).toContain('<bool name="Interactable">true</bool>');
      expect(models["tentando.rbxmx"].propsByName.Reenviar).toContain('<bool name="Interactable">false</bool>');
      expect(ux.expected.timedDismissal).toBe(false);
    }
    if (row.key === "confirmacao-com-escopo") {
      const nodes = models["modelo.rbxmx"].propsByName;
      expect(nodes.Manter).toContain('<int name="SelectionOrder">1</int>');
      expect(nodes.Reiniciar).toContain('<int name="SelectionOrder">2</int>');
      expect(nodes.ImpactoDesc0).toContain("Checkpoint atual");
      expect(nodes.ImpactoDesc1).toContain("Itens coletados");
      expect(models["modelo.rbxmx"].links).toBe(2);
    }
  });
}
