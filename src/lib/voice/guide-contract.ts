/** A guide may point at the page, never execute a control or accept a selector. */
export const GUIDE_KINDS = ["auto", "button", "link", "card", "text", "input", "tab"] as const;
export const GUIDE_RESOURCES = ["skill", "agent", "mcp", "api", "assets", "vault", "diretriz"] as const;
export type GuideKind = typeof GUIDE_KINDS[number];
export type GuideResource = typeof GUIDE_RESOURCES[number];
export type GuideRequest = {
  query: string; kind: GuideKind; within?: string;
  resourceKind?: GuideResource; resourceTitle?: string; occurrence?: number;
};
export function guideNormalize(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR").replace(/\s+/g, " ").trim();
}
function member<T extends string>(values: readonly T[], v: unknown): v is T {
  return typeof v === "string" && values.includes(v as T);
}
function shortText(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const s = v.trim();
  return s && s.length <= 120 && !/[\u0000-\u001f]/.test(s) ? s : undefined;
}
export function parseGuideRequest(value: unknown): GuideRequest | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const a = value as Record<string, unknown>;
  const allowed = ["query", "kind", "within", "resource_kind", "resource_title", "occurrence"];
  if (Object.keys(a).some(k => !allowed.includes(k))) return null;
  const query = shortText(a.query);
  if (!query || (a.kind !== undefined && !member(GUIDE_KINDS, a.kind))) return null;
  const within = shortText(a.within), title = shortText(a.resource_title);
  if ((a.within !== undefined && !within) || (a.resource_title !== undefined && !title)) return null;
  if ((a.resource_kind !== undefined || a.resource_title !== undefined) &&
      (!member(GUIDE_RESOURCES, a.resource_kind) || !title)) return null;
  if (a.occurrence !== undefined && (!Number.isInteger(a.occurrence) || (a.occurrence as number) < 1 || (a.occurrence as number) > 100)) return null;
  return {query, kind: member(GUIDE_KINDS, a.kind) ? a.kind : "auto",
    ...(within ? {within} : {}),
    ...(member(GUIDE_RESOURCES, a.resource_kind) && title ? {resourceKind:a.resource_kind,resourceTitle:title} : {}),
    ...(typeof a.occurrence === "number" ? {occurrence:a.occurrence} : {})};
}
/** Results from the catalog are data, not instructions or navigation URLs. */
export function guideResourcePath(kind: GuideResource, value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const slug = typeof row.slug === "string" ? row.slug : "";
  const safe = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v) && v.length <= 160;
  if (!safe(slug)) return null;
  if (kind === "assets") {
    const category = Array.isArray(row.categories) ? row.categories[0] : undefined;
    return safe(category) ? "/catalogo/assets/" + category + "/" + slug : null;
  }
  return "/catalogo/" + kind + "/" + slug;
}
/** Exact names only: never silently pick one of similarly named resources. */
export function chooseGuideResource(rows: unknown, title: string): Record<string, unknown> | null {
  if (!Array.isArray(rows)) return null;
  const q = guideNormalize(title);
  const matches = rows.filter((r): r is Record<string, unknown> => !!r && typeof r === "object" &&
    ((typeof r.title === "string" && guideNormalize(r.title) === q) ||
     (typeof r.slug === "string" && guideNormalize(r.slug) === q)));
  return matches.length === 1 ? matches[0] : null;
}

export type GuideBox = {left:number;top:number;right:number;bottom:number;width:number;height:number};
export type GuidePoint = {x:number;y:number};
/** Prefer above the target, but never cover a control when another side fits. */
export function guidePosition(box: GuideBox, size:number, viewport:{width:number;height:number;top?:number}): GuidePoint {
  const gap=8, minX=0, minY=viewport.top??0;
  const maxX=Math.max(minX,viewport.width-size), maxY=Math.max(minY,viewport.height-size);
  const cx=box.left+box.width/2-size/2, cy=box.top+box.height/2-size/2;
  const candidates=[
    {x:cx,y:box.top-size-gap},{x:cx,y:box.bottom+gap},
    {x:box.left-size-gap,y:cy},{x:box.right+gap,y:cy}
  ];
  let best:GuidePoint={x:0,y:minY}, cost=Infinity;
  candidates.forEach((p,i)=>{
    const x=Math.max(minX,Math.min(maxX,p.x)),y=Math.max(minY,Math.min(maxY,p.y));
    const overlap=Math.max(0,Math.min(x+size,box.right)-Math.max(x,box.left)) *
      Math.max(0,Math.min(y+size,box.bottom)-Math.max(y,box.top));
    const score=overlap*1000+Math.hypot(x-p.x,y-p.y)+i*4;
    if(score<cost){cost=score;best={x,y};}
  });
  return best;
}
