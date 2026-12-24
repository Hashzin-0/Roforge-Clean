/**
 * FBX 7.4 binary geometry export. Only physical Parts become meshes.
 * ScreenGui, SurfaceGui, Luau and motion are not FBX features.
 */
import type { UiDocument } from "./schema";
import { spatialWorldPosition } from "./editor3d";
type Spatial = { name: string; position: { x: number; y: number; z: number }; rotation: { x: number; y: number; z: number };
  size: { x: number; y: number; z: number }; color: string; plane?: boolean };
type Prop = { kind: string; value: string | number | number[] };
type Node = { name: string; properties?: Prop[]; children?: Node[] };
const encoder = new TextEncoder();
const bytes = (...parts: number[]) => Uint8Array.from(parts);
function concat(parts: Uint8Array[]): Uint8Array {
  const data = new Uint8Array(parts.reduce((n, item) => n + item.length, 0));
  let offset = 0; for (const part of parts) { data.set(part, offset); offset += part.length; }
  return data;
}
function scalar(value: number, kind: "u32" | "i32" | "f64" | "i64"): Uint8Array {
  const size = kind === "f64" || kind === "i64" ? 8 : 4;
  const buffer = new ArrayBuffer(size); const view = new DataView(buffer);
  if (kind === "f64") view.setFloat64(0, value, true);
  else if (kind === "i64") view.setBigInt64(0, BigInt(value), true);
  else if (kind === "i32") view.setInt32(0, value, true);
  else view.setUint32(0, value, true);
  return new Uint8Array(buffer);
}
const s = (value: string): Prop => ({ kind: "S", value });
const flag = (value: boolean): Prop => ({ kind: "C", value: value ? 1 : 0 });
const i = (value: number): Prop => ({ kind: "I", value });
const l = (value: number): Prop => ({ kind: "L", value });
const d = (value: number): Prop => ({ kind: "D", value });
const arr = (value: number[], integer = false): Prop => ({ kind: integer ? "i" : "d", value });
const n = (name: string, properties: Prop[] = [], children: Node[] = []): Node => ({ name, properties, children });
function propBytes(prop: Prop): Uint8Array {
  if (prop.kind === "S") {
    const data = encoder.encode(prop.value as string);
    return concat([bytes(83), scalar(data.length, "u32"), data]);
  }
  if (prop.kind === "C") return bytes(67, prop.value ? 0x54 : 0x46);
  if (prop.kind === "I") return concat([bytes(73), scalar(prop.value as number, "i32")]);
  if (prop.kind === "L") return concat([bytes(76), scalar(prop.value as number, "i64")]);
  if (prop.kind === "D") return concat([bytes(68), scalar(prop.value as number, "f64")]);
  const values = prop.value as number[];
  const integer = prop.kind === "i";
  const data = concat(values.map(value => scalar(value, integer ? "i32" : "f64")));
  return concat([bytes(prop.kind.charCodeAt(0)), scalar(values.length, "u32"), scalar(0, "u32"),
    scalar(data.length, "u32"), data]);
}
const NULL_RECORD = new Uint8Array(13);
function encodeNode(node: Node, start: number): Uint8Array {
  const name = encoder.encode(node.name);
  if (name.length > 255) throw new Error("Nome de nó FBX excede 255 bytes.");
  const properties = concat((node.properties ?? []).map(propBytes));
  const prefixSize = 13 + name.length + properties.length;
  const children: Uint8Array[] = [];
  let end = start + prefixSize;
  for (const descendant of node.children ?? []) {
    const encoded = encodeNode(descendant, end);
    children.push(encoded); end += encoded.length;
  }
  if (children.length) { children.push(NULL_RECORD); end += NULL_RECORD.length; }
  const header = concat([
    scalar(end, "u32"), scalar((node.properties ?? []).length, "u32"),
    scalar(properties.length, "u32"), bytes(name.length), name
  ]);
  return concat([header, properties, ...children]);
}
function props70(properties: Node[]): Node { return n("Properties70", [], properties); }
function p(name: string, type: string, category: string, ...values: number[]): Node {
  return n("P", [s(name), s(type), s(category), s("A"), ...values.map(value => type === "int" ? i(value) : d(value))]);
}
function rgb(hex: string): [number, number, number] {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return [0.41, 0.53, 0.36];
  return [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16) / 255) as [number, number, number];
}
function meshGeometry(plane: boolean): { vertices: number[]; polygons: number[]; normals: number[]; uvs: number[]; uvIndices: number[] } {
  const vertices: number[] = [];
  const polygons: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const uvIndices: number[] = [];
  const faces: Array<{ vertices: number[][]; normal: number[] }> = plane ? [
    { vertices: [[-.5, -.5, 0], [.5, -.5, 0], [.5, .5, 0], [-.5, .5, 0]], normal: [0, 0, 1] }
  ] : [
    { vertices: [[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]], normal: [0,0,1] },
    { vertices: [[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]], normal: [0,0,-1] },
    { vertices: [[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5]], normal: [1,0,0] },
    { vertices: [[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5]], normal: [-1,0,0] },
    { vertices: [[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]], normal: [0,1,0] },
    { vertices: [[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]], normal: [0,-1,0] }
  ];
  for (const face of faces) {
    const offset = vertices.length / 3;
    face.vertices.forEach((point, index) => {
      vertices.push(...point);
      normals.push(...face.normal);
      uvs.push(index === 0 || index === 3 ? 0 : 1, index < 2 ? 0 : 1);
      uvIndices.push(offset + index);
      polygons.push(index === 3 ? -(offset + index + 1) : offset + index);
    });
  }
  return { vertices, polygons, normals, uvs, uvIndices };
}
function geometry(id: number, name: string, plane: boolean): Node {
  const mesh = meshGeometry(plane);
  return n("Geometry", [l(id), s("Geometry::" + name), s("Mesh")], [
    n("Vertices", [arr(mesh.vertices)]),
    n("PolygonVertexIndex", [arr(mesh.polygons, true)]),
    n("LayerElementNormal", [i(0)], [
      n("Version", [i(101)]), n("Name", [s("")]),
      n("MappingInformationType", [s("ByPolygonVertex")]),
      n("ReferenceInformationType", [s("Direct")]),
      n("Normals", [arr(mesh.normals)])
    ]),
    n("LayerElementUV", [i(0)], [
      n("Version", [i(101)]), n("Name", [s("UVMap")]),
      n("MappingInformationType", [s("ByPolygonVertex")]),
      n("ReferenceInformationType", [s("IndexToDirect")]),
      n("UV", [arr(mesh.uvs)]), n("UVIndex", [arr(mesh.uvIndices, true)])
    ]),
    n("LayerElementMaterial", [i(0)], [
      n("Version", [i(101)]), n("Name", [s("")]),
      n("MappingInformationType", [s("AllSame")]),
      n("ReferenceInformationType", [s("IndexToDirect")]),
      n("Materials", [arr([0], true)])
    ]),
    n("Layer", [i(0)], [
      n("Version", [i(100)]),
      n("LayerElement", [], [n("Type", [s("LayerElementNormal")]), n("TypedIndex", [i(0)])]),
      n("LayerElement", [], [n("Type", [s("LayerElementUV")]), n("TypedIndex", [i(0)])]),
      n("LayerElement", [], [n("Type", [s("LayerElementMaterial")]), n("TypedIndex", [i(0)])])
    ])
  ]);
}
function model(id: number, mesh: Spatial): Node {
  return n("Model", [l(id), s("Model::" + mesh.name), s("Mesh")], [
    n("Version", [i(232)]),
    props70([
      p("Lcl Translation", "Lcl Translation", "", mesh.position.x, mesh.position.y, mesh.position.z),
      p("Lcl Rotation", "Lcl Rotation", "", mesh.rotation.x, mesh.rotation.y, mesh.rotation.z),
      p("Lcl Scaling", "Lcl Scaling", "", mesh.size.x, mesh.size.y, mesh.size.z)
    ]),
    n("Shading", [flag(true)]),
    n("Culling", [s("CullingOff")])
  ]);
}
function material(id: number, mesh: Spatial): Node {
  const color = rgb(mesh.color);
  return n("Material", [l(id), s("Material::" + mesh.name), s("")], [
    n("Version", [i(102)]), n("ShadingModel", [s("phong")]),
    n("MultiLayer", [i(0)]),
    props70([
      p("DiffuseColor", "Color", "", ...color),
      p("AmbientColor", "Color", "", ...color),
      p("Opacity", "Number", "", 1)
    ])
  ]);
}
export type FbxExportResult = { data: Uint8Array; warnings: string[]; meshCount: number };
export function exportFbx(document: UiDocument): FbxExportResult {
  const primary = document.spatial3d;
  const parts: Spatial[] = primary ? [{
    name: primary.partName,
    position: primary.position, rotation: primary.rotation,
    size: primary.size, color: "#69865b"
  }] : [];
  for (const part of document.spatialParts ?? []) parts.push({
    name: part.name, position: primary ? spatialWorldPosition(primary, part) : part.position,
    rotation: primary ? { x: primary.rotation.x + part.rotation.x, y: primary.rotation.y + part.rotation.y,
      z: primary.rotation.z + part.rotation.z } : part.rotation,
    size: part.size, color: part.color
  });
  if (!parts.length) parts.push({
    name: document.root.name.replace(/[^a-zA-Z0-9_ -]/g, "_") || "UI_Plane",
    position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 },
    size: { x: 9.6, y: 5.4, z: 1 }, color: "#69865b", plane: true
  });
  const warnings = [
    ...(primary && (primary.rotation.x || primary.rotation.y || primary.rotation.z) && document.spatialParts?.length
      ? ["Rotações compostas das Parts secundárias são aproximações em Euler; confira a orientação no software 3D."] : []),
    "FBX exporta apenas geometria. GuiObjects, imagens, fontes, scripts Luau, animações Motion e eventos não são transportados.",
    ...(primary ? [] : ["A interface 2D foi representada como um plano simples, sem textura."])
  ];
  const nodes: Node[] = [
    n("FBXHeaderExtension", [], [
      n("FBXHeaderVersion", [i(1003)]), n("FBXVersion", [i(7400)]), n("Creator", [s("Roforge")])
    ]),
    n("GlobalSettings", [], [
      n("Version", [i(1000)]),
      props70([p("UpAxis", "int", "Integer", 1), p("UpAxisSign", "int", "Integer", 1),
        p("FrontAxis", "int", "Integer", 2), p("FrontAxisSign", "int", "Integer", 1),
        p("CoordAxis", "int", "Integer", 0), p("CoordAxisSign", "int", "Integer", 1),
        p("UnitScaleFactor", "double", "Number", 1)])
    ]),
    n("Definitions", [], [
      n("Version", [i(100)]), n("Count", [i(parts.length * 3)]),
      ...["Geometry", "Model", "Material"].map(type =>
        n("ObjectType", [s(type)], [n("Count", [i(parts.length)])]))
    ])
  ];
  const objects: Node[] = [];
  const connections: Node[] = [];
  parts.forEach((part, index) => {
    const id = 10000 + index * 3;
    objects.push(geometry(id, part.name, Boolean(part.plane)));
    objects.push(model(id + 1, part));
    objects.push(material(id + 2, part));
    connections.push(n("C", [s("OO"), l(id), l(id + 1)]));
    connections.push(n("C", [s("OO"), l(id + 1), l(0)]));
    connections.push(n("C", [s("OO"), l(id + 2), l(id + 1)]));
  });
  nodes.push(n("Objects", [], objects), n("Connections", [], connections), n("Takes", [], [n("Current", [s("")])]));
  const header = concat([encoder.encode("Kaydara FBX Binary  "), bytes(0, 26, 0), scalar(7400, "u32")]);
  const chunks: Uint8Array[] = [header];
  let offset = header.length;
  for (const node of nodes) { const encoded = encodeNode(node, offset); chunks.push(encoded); offset += encoded.length; }
  chunks.push(NULL_RECORD);
  // FBX 7.4 footer: top-level NULL, 16-byte file identifier,
  // alignment to 16 bytes, zero marker, version, 120 reserved bytes and trailer.
  // Geometry output is intentionally deterministic, so the file ID is zero.
  offset += NULL_RECORD.length;
  chunks.push(new Uint8Array(16));
  offset += 16;
  const padding = (16 - (offset % 16)) % 16;
  chunks.push(new Uint8Array(padding));
  chunks.push(new Uint8Array(4));
  chunks.push(scalar(7400, "u32"));
  chunks.push(new Uint8Array(120));
  chunks.push(bytes(0xfa, 0xbc, 0xab, 0x09, 0xd0, 0xc8, 0xd4, 0x66,
    0xb1, 0x76, 0xfb, 0x83, 0x1c, 0xf7, 0x26, 0x7e));
  return { data: concat(chunks), warnings, meshCount: parts.length };
}
