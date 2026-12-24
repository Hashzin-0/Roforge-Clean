import type { UiDocument, UiNode, UiSpatial3D, UiSpatialPart } from "./schema";
import { buildRoundedVectorPath } from "./vector-geometry";
import { strokeDashArray } from "./graphic-strokes";
import { appearancePng, appearanceSignature } from "./graphic-appearance-assets";
import { canBakeGraphicAppearance } from "./graphic-appearance-compiler";

type ZipEntry = { name: string; data: Uint8Array };

function safeName(value: string): string {
  return value.normalize("NFKD").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "shape";
}

function readUdim(value: unknown): { scale: number; offset: number } {
  if (!value || typeof value !== "object" || !("type" in value) || value.type !== "UDim") return { scale: 0, offset: 0 };
  return value as unknown as { scale: number; offset: number };
}

function readUdim2(value: unknown): { x: { scale: number; offset: number }; y: { scale: number; offset: number } } {
  if (!value || typeof value !== "object" || !("type" in value) || value.type !== "UDim2") return {
    x: { scale: 0, offset: 0 }, y: { scale: 0, offset: 0 }
  };
  return value as unknown as { x: { scale: number; offset: number }; y: { scale: number; offset: number } };
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const separator = dataUrl.indexOf(",");
  if (separator < 0) throw new Error("Data URL de imagem inválida.");
  const binary = atob(dataUrl.slice(separator + 1));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function shapeSvg(node: UiNode): string {
  const shape = node.editorData!.vectorShape!;
  const corner = node.children.find((child) => child.className === "UICorner");
  const radius = (name: string) => {
    const value = readUdim(corner?.properties[name] ?? corner?.properties.CornerRadius);
    return value.scale * 1000 + value.offset * (1000 / 1024);
  };
  const d = buildRoundedVectorPath(shape, {
    topLeft: radius("TopLeftRadius"), topRight: radius("TopRightRadius"),
    bottomRight: radius("BottomRightRadius"), bottomLeft: radius("BottomLeftRadius")
  });
  const shadow = node.children.find((child) => child.className === "UIShadow" && child.properties.Enabled !== false);
  const offset = readUdim2(shadow?.properties.Offset);
  const spread = readUdim2(shadow?.properties.Spread);
  const blur = readUdim(shadow?.properties.BlurRadius);
  const shadowColor = shadow?.properties.Color && typeof shadow.properties.Color === "object" && "r" in shadow.properties.Color
    ? shadow.properties.Color as { r: number; g: number; b: number } : { r: 0, g: 0, b: 0 };
  const shadowAlpha = 1 - (typeof shadow?.properties.Transparency === "number" ? shadow.properties.Transparency : 0);
  const spreadRadius = Math.max(spread.x.offset + spread.x.scale * 512, spread.y.offset + spread.y.scale * 512) / 2;
  const blurRadius = Math.max(0, blur.offset + blur.scale * 512);
  const dx = offset.x.offset + offset.x.scale * 1024;
  const dy = offset.y.offset + offset.y.scale * 1024;
  const rgb = `rgb(${Math.round(shadowColor.r * 255)},${Math.round(shadowColor.g * 255)},${Math.round(shadowColor.b * 255)})`;
  const inset = shadow?.properties.Inset === true;
  const shadowMarkup = shadow ? (inset
    ? `<filter id="vector-shadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="${blurRadius}" result="blur"/><feOffset in="blur" dx="${dx}" dy="${dy}" result="offsetBlur"/><feComposite in="SourceAlpha" in2="offsetBlur" operator="out" result="shadowAlpha"/><feFlood flood-color="${rgb}" flood-opacity="${shadowAlpha}" result="shadowColor"/><feComposite in="shadowColor" in2="shadowAlpha" operator="in" result="shadow"/><feComposite in="SourceGraphic" in2="shadow" operator="over"/></filter>`
    : `<filter id="vector-shadow" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius="${spreadRadius}" result="spread"/><feGaussianBlur in="spread" stdDeviation="${blurRadius}" result="blur"/><feOffset in="blur" dx="${dx}" dy="${dy}" result="offsetBlur"/><feFlood flood-color="${rgb}" flood-opacity="${shadowAlpha}" result="color"/><feComposite in="color" in2="offsetBlur" operator="in" result="shadow"/><feMerge><feMergeNode in="shadow"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`) : "";
  const fill = shape.closed === false ? "none" : shape.fill;
  const stroke = shape.strokeWidth > 0 ? `stroke="${shape.stroke}" stroke-width="${shape.strokeWidth * 10}"${strokeDashArray(shape.strokeStyle, shape.strokeWidth * 10, (shape.dashLength ?? 12) * 10, (shape.dashGap ?? 6) * 10) ? ` stroke-dasharray="${strokeDashArray(shape.strokeStyle, shape.strokeWidth * 10, (shape.dashLength ?? 12) * 10, (shape.dashGap ?? 6) * 10)}"` : ""}` : 'stroke="none"';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1000 1000"><defs>${shadowMarkup}</defs><path d="${d}" fill-rule="evenodd" fill="${fill}" ${stroke} stroke-linecap="${shape.strokeStyle === "dotted" ? "round" : shape.strokeStyle === "dashed" ? "butt" : "round"}" stroke-linejoin="round" ${shadow ? 'filter="url(#vector-shadow)"' : ""}/></svg>`;
}

async function rasterize(node: UiNode): Promise<Uint8Array> {
  const svgBlob = new Blob([shapeSvg(node)], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Não foi possível rasterizar uma forma vetorial."));
      element.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 1024;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D indisponível para exportar os assets.");
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const png = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Falha ao gerar PNG.")), "image/png");
    });
    return new Uint8Array(await png.arrayBuffer());
  } finally {
    URL.revokeObjectURL(url);
  }
}

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const output = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) { output.set(part, offset); offset += part.length; }
  return output;
}

function createZip(entries: ZipEntry[]): Uint8Array {
  const encoder = new TextEncoder();
  const local: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = encoder.encode(entry.name);
    const crc = crc32(entry.data);
    const header = new Uint8Array(30 + name.length);
    const view = new DataView(header.buffer);
    view.setUint32(0, 0x04034b50, true); view.setUint16(4, 20, true);
    view.setUint16(6, 0, true); view.setUint16(8, 0, true);
    view.setUint16(10, 0, true); view.setUint16(12, 33, true);
    view.setUint32(14, crc, true); view.setUint32(18, entry.data.length, true);
    view.setUint32(22, entry.data.length, true); view.setUint16(26, name.length, true);
    view.setUint16(28, 0, true); header.set(name, 30);
    local.push(header, entry.data);

    const directory = new Uint8Array(46 + name.length);
    const directoryView = new DataView(directory.buffer);
    directoryView.setUint32(0, 0x02014b50, true); directoryView.setUint16(4, 20, true);
    directoryView.setUint16(6, 20, true); directoryView.setUint16(8, 0, true);
    directoryView.setUint16(10, 0, true); directoryView.setUint16(12, 0, true);
    directoryView.setUint16(14, 33, true); directoryView.setUint32(16, crc, true);
    directoryView.setUint32(20, entry.data.length, true); directoryView.setUint32(24, entry.data.length, true);
    directoryView.setUint16(28, name.length, true); directoryView.setUint16(30, 0, true);
    directoryView.setUint16(32, 0, true); directoryView.setUint16(34, 0, true);
    directoryView.setUint16(36, 0, true); directoryView.setUint32(38, 0, true);
    directoryView.setUint32(42, offset, true); directory.set(name, 46);
    central.push(directory);
    offset += header.length + entry.data.length;
  }
  const centralBytes = concat(central);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true); endView.setUint16(4, 0, true);
  endView.setUint16(6, 0, true); endView.setUint16(8, entries.length, true);
  endView.setUint16(10, entries.length, true); endView.setUint32(12, centralBytes.length, true);
  endView.setUint32(16, offset, true); endView.setUint16(20, 0, true);
  return concat([...local, centralBytes, end]);
}

function parentSize(node: UiNode, parent: { width: number; height: number }): { width: number; height: number } {
  const size = node.properties.Size;
  if (!size || typeof size !== "object" || size.type !== "UDim2") return parent;
  return {
    width: Math.max(1, size.x.scale * parent.width + size.x.offset),
    height: Math.max(1, size.y.scale * parent.height + size.y.offset)
  };
}
function collectNodes(root: UiNode, dimensions = { width: 960, height: 540 }):
  Array<{ node: UiNode; size: { width: number; height: number } }> {
  const size = root.className === "ScreenGui" || root.className === "SurfaceGui" ? dimensions : parentSize(root, dimensions);
  return [{ node: root, size }, ...root.children.flatMap(child => collectNodes(child,size))];
}
function renderSize(size: { width: number; height: number }): { width: number; height: number } {
  const factor = Math.min(1, 1024 / Math.max(size.width,size.height));
  return { width: Math.max(1,Math.round(size.width*factor)), height: Math.max(1,Math.round(size.height*factor)) };
}

function surfaceSize(surface: UiSpatial3D | UiSpatialPart): {width: number; height: number} {
  const horizontal = surface.face === "Left" || surface.face === "Right" ? surface.size.z : surface.size.x;
  const vertical = surface.face === "Top" || surface.face === "Bottom" ? surface.size.z : surface.size.y;
  return { width: horizontal * surface.pixelsPerStud, height: vertical * surface.pixelsPerStud };
}
function collectAssetNodes(document: UiDocument) {
  const rootSize = document.spatial3d ? surfaceSize(document.spatial3d) : {width:960,height:540};
  return [...collectNodes(document.root,rootSize), ...(document.spatialParts ?? []).flatMap(part =>
    part.nodes.flatMap(root => collectNodes(root,surfaceSize(part))))];
}

export async function downloadRobloxPackage(document: UiDocument, luau: string): Promise<void> {
  const allNodes = collectAssetNodes(document);
  const vectorNodes = allNodes.filter(({node}) => node.editorData?.vectorShape);
  const imageNodes = allNodes.filter(({node}) => node.editorData?.uploadedImage && !node.editorData?.vectorShape);
  const appearanceNodes = allNodes.filter(({node}) => canBakeGraphicAppearance(node));
  const entries: ZipEntry[] = [
    { name: "roforge-ui.lua", data: new TextEncoder().encode(luau) },
    { name: "roforge-ui.json", data: new TextEncoder().encode(JSON.stringify(document, null, 2)) }
  ];
  const assets: Array<{ nodeId: string; nodeName: string; file: string; robloxClass: "ImageLabel" | "ImageButton"; property: "Image"; kind: "vector" | "image" | "effect"; targetChild?: string; textureWidth?: number; textureHeight?: number }> = [];
  for (const { node } of vectorNodes) {
    const file = `assets/${safeName(node.name)}-${safeName(node.id)}.png`;
    entries.push({ name: file, data: await rasterize(node) });
    assets.push({ nodeId: node.id, nodeName: node.name, file, robloxClass: "ImageLabel", property: "Image", kind: "vector" });
  }
  const generatedEffectTextures = new Map<string, string>();
  for (const { node, size } of appearanceNodes) {
    const file = `assets/${safeName(node.name)}-${safeName(node.id)}-effect.png`;
    const color = node.properties.BackgroundColor3;
    const baseColor = color && typeof color === "object" && color.type === "Color3" ?
      "#" + [color.r,color.g,color.b].map(v => Math.round(v * 255).toString(16).padStart(2,"0")).join("") : undefined;
    const pixels = renderSize(size);
    const appearance = node.editorData!.graphicAppearance!;
    const alphaImage = appearance.mask === "alpha" ? node.editorData?.uploadedImage : undefined;
    const baseOpacity = typeof node.properties.BackgroundTransparency === "number" ? 1 - node.properties.BackgroundTransparency : 1;
    const signature = appearanceSignature(appearance, baseColor, pixels.width, pixels.height, baseOpacity);
    // Distinct source PNGs cannot safely share effect textures.
    const reused = alphaImage ? undefined : generatedEffectTextures.get(signature);
    const actualFile = reused ?? file;
    if (!reused) {
      entries.push({ name: file, data: await appearancePng(appearance, pixels.width, baseColor, pixels.height, alphaImage?.dataUrl, baseOpacity) });
      if (!alphaImage) generatedEffectTextures.set(signature, file);
    }
    assets.push({ nodeId: node.id, nodeName: node.name, file: actualFile, robloxClass: "ImageLabel",
      property: "Image", kind: "effect", targetChild: "__RoforgeAppearanceImage", textureWidth: pixels.width, textureHeight: pixels.height });
  }
  for (const { node } of imageNodes) {
    const image = node.editorData!.uploadedImage!;
    const extension = image.mimeType === "image/jpeg" ? "jpg" : "png";
    const file = `assets/${safeName(node.name)}-${safeName(node.id)}.${extension}`;
    entries.push({ name: file, data: dataUrlToBytes(image.dataUrl) });
    assets.push({
      nodeId: node.id,
      nodeName: node.name,
      file,
      robloxClass: node.className === "ImageButton" ? "ImageButton" : "ImageLabel",
      property: "Image",
      kind: "image"
    });
  }
  entries.push({
    name: "assets-manifest.json",
    data: new TextEncoder().encode(JSON.stringify({
      version: 1,
      note: "O Roblox Studio gera o asset ID durante a importação. Associe o ID gerado à propriedade Image da instância indicada. Shapes vetoriais já incluem geometria e efeitos rasterizados; imagens enviadas mantêm o formato PNG/JPEG original.",
      assets
    }, null, 2))
  });
  entries.push({
    name: "IMPORTAR-ASSETS.txt",
    data: new TextEncoder().encode([
      "ROFORGE — IMPORTAÇÃO DE IMAGENS E FORMAS VETORIAIS",
      "",
      "1. Abra o Roblox Studio e importe os arquivos PNG/JPG da pasta assets pelo Importer ou Asset Manager.",
      "2. O Studio cria um asset e disponibiliza o ID automaticamente para cada arquivo.",
      "3. Consulte assets-manifest.json para localizar a instância de destino e sua classe (ImageLabel ou ImageButton).",
      "3a. Para arquivos -effect.png, configure a Image do filho __RoforgeAppearanceImage do elemento identificado pelo nodeId.",
      "4. Defina a propriedade Image com o asset URI gerado pelo Studio (rbxassetid://...).",
      "5. O arquivo Luau inclui comentários nos pontos que dependem desses assets.",
      "6. Em formas vetoriais, UICorner e UIShadow já estão incorporados ao PNG; não os adicione ao contêiner retangular.",
      "7. Mantenha botões e textos nativos; aplique apenas o PNG de efeitos à camada decorativa.",
      "",
      "Os arquivos enviados mantêm o conteúdo PNG/JPEG original; as formas vetoriais são rasterizadas em PNG transparente."
    ].join("\n"))
  });
  const zip = createZip(entries);
  const zipBuffer = zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength) as ArrayBuffer;
  const blob = new Blob([zipBuffer], { type: "application/zip" });
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement("a");
  anchor.href = url;
  anchor.download = `${safeName(document.name)}-roblox-package.zip`;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
