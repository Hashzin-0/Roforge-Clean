import { fractureBounds, fractureContact, fractureQueue, makeFractureField, type FractureBox, type FractureLayer, type FracturePoint, type FractureSide } from "./theme-fracture-geometry";
import { fractureFront } from "./theme-fracture-front";
import type { SiteTheme } from "./theme-preference";

const PROP = {
  surface: ["backgroundColor", "backgroundImage", "boxShadow"],
  border: ["borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor", "outlineColor"],
  ink: ["color", "fill", "stroke", "textShadow", "caretColor"],
} as const;
type Paint = Record<string, string>;
const SIDES: readonly FractureSide[] = ["Top", "Right", "Bottom", "Left"];
const TARGETS = [
  ".site-shell", ".site-brand", ".rf-home-reference", ".rf-catalog-reference", ".profile-page-shell",
  "header", "nav", "section", "article", "footer", "aside", "[data-theme-layer]",
  "button", "summary", "a", "input", "textarea", "select", "[role=button]", "[role=tab]",
  ".cd", ".ct", ".bar", ".pv", ".row", ".chip", ".rf-seal", ".rf-stat",
  ".cd .m", ".cd .dc", ".cd .rf-tag", ".rf-floating-label",
  "h1", "h2", "h3", "h4", "p", "li", "label",
  "svg", "svg [fill]:not([fill=none])", "svg [stroke]:not([stroke=none])",
].join(",");
const DURATION = 930;
let current: (() => void) | undefined;

function readPaint(node: Element) {
  const style = getComputedStyle(node);
  const paint: Paint = {};
  for (const props of Object.values(PROP)) for (const p of props) paint[p] = style[p];
  // CSS computes a color even when there is no painted border.
  for (const side of SIDES) if (!(parseFloat(style[`border${side}Width`]) > 0)) delete paint[`border${side}Color`];
  if (style.outlineStyle === "none") delete paint.outlineColor;
  if (!(node instanceof SVGElement)) { delete paint.fill; delete paint.stroke; }
  return paint;
}

export function changeThemeWithFracture(next: SiteTheme, point: FracturePoint, commit: () => void) {
  current?.();
  const root = document.documentElement;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  if (motion.matches || root.dataset.motion === "off" || document.visibilityState === "hidden" ||
      typeof Element.prototype.animate !== "function" || !document.body || !innerWidth || !innerHeight) {
    commit();
    return;
  }
  const width = innerWidth, height = innerHeight;
  const { origin } = fractureBounds(point, width, height);
  const field = makeFractureField(origin, width, height);
  const targets = [root, document.body, ...document.querySelectorAll(TARGETS)];
  // Restrict paint work to the viewport, including cards in the visible carousel.
  // The rest get the final live palette and never require a running animation.
  const records: { node: Element; box: FractureBox; before: Paint }[] = [];
  for (const node of targets) {
    if (records.length >= 200) break;
    const rect = node.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.right <= 0 || rect.bottom <= 0 || rect.top >= height || rect.left >= width) continue;
    // Scroll-snap carousels may contain nodes inside the viewport but clipped by a scroll port.
    const rail = node.closest(".rf-carousel");
    const clip = rail && rail !== node ? rail.getBoundingClientRect() : undefined;
    const box = {
      left: Math.max(0, clip?.left ?? 0, rect.left), top: Math.max(0, clip?.top ?? 0, rect.top),
      right: Math.min(width, clip?.right ?? width, rect.right), bottom: Math.min(height, clip?.bottom ?? height, rect.bottom),
    };
    if (box.left >= box.right || box.top >= box.bottom) continue;
    records.push({ node, box, before: readPaint(node) });
  }

  const active: Animation[] = [];
  let end = 0;
  const cancel = () => {
    clearTimeout(end);
    for (const a of active) a.cancel();
    front?.remove();
    for (const { node } of records) node.removeAttribute("data-rf-theme-animating");
    delete root.dataset.themeFracture;
    window.removeEventListener("resize", cancel);
    motion.removeEventListener("change", cancel);
    document.removeEventListener("visibilitychange", cancel);
    if (current === cancel) current = undefined;
  };
  const front = fractureFront(field, width, height, next);
  current = cancel;

  root.dataset.themeFracture = next;
  for (const { node } of records) node.setAttribute("data-rf-theme-animating", "");
  // Commit the semantic state/persistence exactly once. Before painting, put
  // each visible element's original computed paint back via backwards fill.
  commit();
  const resolved = records.map(record => ({ ...record, after: readPaint(record.node) }));
  const run = (node: Element, from: Paint, to: Paint, delay: number, duration: number, easing: string) => {
    if (!Object.keys(from).length) return;
    try { active.push(node.animate([from, to], { delay, duration, easing, fill: "backwards" })); } catch {}
  };
  for (const { node, box, before, after } of resolved) {
    const changed = (key: string) => before[key] && after[key] && before[key] !== after[key];
    const { side, time } = fractureContact(box, origin, field);
    const shell = node === root || node === document.body || node.matches(".rf-home-reference,.rf-catalog-reference,.site-shell");
    const delay = time * DURATION;
    const direction = Math.random() < .5 ? 1 : -1;
    const first = Math.random() < .72 ? SIDES.indexOf(side) : Math.floor(Math.random() * SIDES.length);
    fractureQueue(PROP.border.some(changed)).forEach((layer: FractureLayer, index) => {
      const start = delay + index * (26 + Math.random() * 32);
      const duration = layer === "border" ? 85 + Math.random() * 115
        : layer === "surface" ? (shell ? 360 : 155) + Math.random() * 245
        : 105 + Math.random() * 220;
      const from: Paint = {}, to: Paint = {};
      for (const key of PROP[layer]) {
        if (!changed(key)) continue;
        if (key === "backgroundImage") {
          // Incompatible gradient lists cannot interpolate. Keep that layer's
          // original texture until its own surface has started to change.
          run(node, { [key]: before[key] }, { [key]: after[key] }, start + duration * .33, 1, "linear");
        } else if (key.startsWith("border")) {
          const at = SIDES.findIndex(side => key === `border${side}Color`);
          const stagger = ((at - first) * direction + SIDES.length) % SIDES.length;
          run(node, { [key]: before[key] }, { [key]: after[key] }, start + stagger * 14, duration, "ease-out");
        } else {
          from[key] = before[key];
          to[key] = after[key];
        }
      }
      run(node, from, to, start, duration, "cubic-bezier(.19,.64,.32,1)");
    });
  }
  front?.start(DURATION);
  window.addEventListener("resize", cancel, { once: true });
  motion.addEventListener("change", cancel, { once: true });
  document.addEventListener("visibilitychange", cancel, { once: true });
  end = window.setTimeout(cancel, DURATION + 810);
}
