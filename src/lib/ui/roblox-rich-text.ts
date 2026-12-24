import type { CSSProperties } from "react";

export type RobloxRichRun = { text: string; style: CSSProperties };
type Style = CSSProperties;
const allowedTags = new Set(["b", "strong", "i", "em", "u", "s", "strike", "font", "stroke", "uppercase", "lowercase", "smallcaps"]);
const attrPattern = /([a-z][a-z-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#[0-9]+|amp|lt|gt|quot|apos|nbsp);/gi, (entity, value: string) => {
    const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
    if (!value.startsWith("#")) return named[value.toLowerCase()] ?? entity;
    const number = value[1]?.toLowerCase() === "x" ? parseInt(value.slice(2), 16) : parseInt(value.slice(1), 10);
    return number > 0 && number <= 0x10ffff && !(number >= 0xd800 && number <= 0xdfff) ? String.fromCodePoint(number) : entity;
  });
}

function color(value: string | undefined): string | undefined {
  return value && /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i.test(value) ? value : undefined;
}
function bounded(value: string | undefined, min: number, max: number): number | undefined {
  if (value === undefined || value.trim() === "") return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : undefined;
}
function attrs(raw: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const item of raw.matchAll(attrPattern)) result[item[1].toLowerCase()] = item[2] ?? item[3] ?? "";
  return result;
}
function styleFor(tag: string, a: Record<string, string>): Style {
  switch (tag) {
    case "b": case "strong": return { fontWeight: 700 };
    case "i": case "em": return { fontStyle: "italic" };
    case "u": return { textDecorationLine: "underline" };
    case "s": case "strike": return { textDecorationLine: "line-through" };
    case "uppercase": return { textTransform: "uppercase" };
    case "lowercase": return { textTransform: "lowercase" };
    case "smallcaps": return { fontVariant: "small-caps" };
    case "font": {
      const transparency = bounded(a.transparency, 0, 1);
      const size = bounded(a.size, 1, 200);
      const face = a.face && /^[a-z0-9 _-]{1,64}$/i.test(a.face) ? a.face : undefined;
      return {
        ...(color(a.color) ? { color: color(a.color) } : {}),
        ...(transparency !== undefined ? { opacity: 1 - transparency } : {}),
        ...(size !== undefined ? { fontSize: size } : {}),
        ...(face ? { fontFamily: face + ", sans-serif" } : {})
      };
    }
    case "stroke": {
      const thickness = bounded(a.thickness, 0, 20) ?? 1;
      const transparency = bounded(a.transparency, 0, 1) ?? 0;
      return {
        WebkitTextStrokeWidth: thickness,
        WebkitTextStrokeColor: color(a.color) ?? "#000000",
        opacity: 1 - transparency
      };
    }
    default: return {};
  }
}
function graphemes(value: string): string[] {
  if (typeof Intl.Segmenter === "function") {
    return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(value), (part) => part.segment);
  }
  return Array.from(value);
}

/** Safe Roblox RichText subset: parses into React text runs; never injects arbitrary HTML. */
export function robloxRichTextRuns(input: string, richText: boolean, maxVisibleGraphemes = -1): RobloxRichRun[] {
  const source = input.slice(0, 100000);
  const runs: RobloxRichRun[] = [];
  const stack: Array<{ tag: string; style: Style }> = [];
  let remaining = maxVisibleGraphemes < 0 ? Infinity : Math.floor(Math.max(0, maxVisibleGraphemes));
  const push = (text: string) => {
    if (!text || remaining <= 0) return;
    const chars = graphemes(decodeEntities(text));
    const shown = chars.slice(0, remaining);
    remaining -= shown.length;
    if (!shown.length) return;
    runs.push({ text: shown.join(""), style: Object.assign({}, ...stack.map((x) => x.style)) as Style });
  };
  if (!richText) {
    const visible = graphemes(source).slice(0, remaining).join("");
    return visible ? [{ text: visible, style: {} }] : [];
  }
  const pattern = /<\s*(\/)?([a-z][a-z0-9-]*)\b([^>]*)>/gi;
  let previous = 0;
  for (const match of source.matchAll(pattern)) {
    push(source.slice(previous, match.index));
    const tag = match[2].toLowerCase();
    if (!allowedTags.has(tag)) push(match[0]);
    else if (match[1]) {
      const index = stack.findLastIndex((item) => item.tag === tag);
      if (index !== -1) stack.splice(index);
    } else if (stack.length < 32) stack.push({ tag, style: styleFor(tag, attrs(match[3])) });
    previous = (match.index ?? 0) + match[0].length;
  }
  push(source.slice(previous));
  return runs;
}
