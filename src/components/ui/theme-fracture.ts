import { fractureBounds, fractureContact, fractureTimeline, localFracture, makeFractureField, type FractureBox, type FractureLayer, type FracturePoint, type FractureSide } from "./theme-fracture-geometry";
import { fractureFront } from "./theme-fracture-front";
import type { SiteTheme } from "./theme-preference";

const PROP = {
  surface: ["backgroundColor", "backgroundImage", "boxShadow"],
  border: ["borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor", "outlineColor"],
  ink: ["color", "fill", "stroke", "textShadow", "caretColor"],
} as const;
const LAYERS = ["border", "surface", "ink"] as const;
const SIDES: readonly FractureSide[] = ["Top", "Right", "Bottom", "Left"];
const BORDER_KEYS = SIDES.map(side => `border${side}Color`);
type Paint = Record<string, string>;
type RecordPaint = { node: Element; box: FractureBox; before: Paint; after: Paint; layers: FractureLayer[]; page: boolean };
type Phase = { layer: FractureLayer; start: number; end: number };
const PAGE = ".rf-home-reference,.rf-catalog-reference,.site-shell,.profile-page-shell,.profile-page-content";
const CHIP = ".rf-showcase-tag,.rf-showcase-tag-overflow,.rf-showcase-seals .rf-seal";
const INDICATOR = ".rf-showcase-rail :is(.rf-signal,.community-usage-indicator,.rf-showcase-favorite)";
const CARD_PAINT = ".rf-showcase-base,.rf-showcase-shade,.rf-showcase-illustration,.rf-showcase-card-contour,.rf-showcase-title";
const HEADER_PAINT = ".rf-header-contour-plate,.rf-header-contour-edge,.rf-header-contour-lip-fill,.rf-header-contour-lip-edge,.rf-site-reference-brand,.rf-site-reference-nav>a";
const SVG_BORDER = ".rf-showcase-card-contour,.rf-header-contour-lip-edge";
const TARGETS = [
  PAGE, CHIP, INDICATOR, CARD_PAINT, HEADER_PAINT, ".rf-showcase-card",
  ".rf-showcase-author-name,.rf-showcase-avatar,.rf-showcase-source",
  "header,nav,main,section,article,footer,aside,form,[data-theme-layer],[data-card-field]",
  "button,summary,a,input,textarea,select,[role=button],[role=tab]",
  ".cd,.ct,.bar,.pv,.row,.chip,.rf-stat,.cd .m,.cd .dc,.cd .rf-tag,.rf-floating-label",
  ".rf-floating-field,.rf-catalog-search-unit,.rf-search-pill,.profile-workspace,.profile-stage,.adaptive-detail-content",
  "h1,h2,h3,h4,p,li,label,strong,small",
  `${CHIP.replaceAll(",",">span,")}>span`, ".rf-signal-original,.rf-queue-seal>svg",
  "svg,svg [fill]:not([fill=none]),svg [stroke]:not([stroke=none])",
].join(",");
const DURATION = 930;
const RADII = { surface: "--rf-fr-surface-radius", border: "--rf-fr-border-radius", ink: "--rf-fr-ink-radius" } as const;
let current: (() => void) | undefined;
let typedRadius = false;
export function cancelThemeFracture(){current?.();}

function initRadii() {
  if (typedRadius) return true;
  if (typeof CSS.registerProperty !== "function") return false;
  for (const name of Object.values(RADII)) {
    try { CSS.registerProperty({ name, syntax: "<length>", inherits: false, initialValue: "-3px" }); }
    catch { /* Already registered after a hot reload. */ }
  }
  typedRadius = true;
  return true;
}

function readPaint(node: Element): Paint {
  const style = getComputedStyle(node);
  const paint: Paint = {};
  // Check visible paint ownership first; don't animate inherited defaults on
  // every child, or run a border animation for a border that is not drawn.
  for (const p of PROP.surface) paint[p] = style[p];
  for (const side of SIDES) if (parseFloat(style[`border${side}Width`]) > 0 && style[`border${side}Style`] !== "none") {
    paint[`border${side}Color`] = style[`border${side}Color`];
  }
  if (style.outlineStyle !== "none") paint.outlineColor = style.outlineColor;
  if (node instanceof HTMLElement && (node.matches("input,textarea,button,select") ||
      Array.from(node.childNodes).some(child => child.nodeType === Node.TEXT_NODE && child.textContent?.trim()))) {
    paint.color = style.color;
    if (style.textShadow !== "none") paint.textShadow = style.textShadow;
  }
  if (node.matches("input,textarea,[contenteditable]")) paint.caretColor = style.caretColor;
  if (node instanceof SVGElement) {
    if (style.fill !== "none") paint.fill = style.fill;
    if (style.stroke !== "none") paint.stroke = style.stroke;
  }
  return paint;
}

function keysFor(node: Element, layer: FractureLayer): readonly string[] {
  if (node.matches(SVG_BORDER)) {
    if (layer === "border") return [...PROP.border, "stroke"];
    if (layer === "ink") return PROP.ink.filter(key => key !== "stroke");
  }
  if (node.matches(".rf-header-contour-lip-fill")) {
    if (layer === "surface") return [...PROP.surface, "fill"];
    if (layer === "ink") return PROP.ink.filter(key => key !== "fill");
  }
  return PROP[layer];
}

function paintOwner(node: Element) {
  if (node.matches(HEADER_PAINT)) return node.closest("header") ?? node;
  if (node.matches(CARD_PAINT)) return node.closest(".rf-showcase-card") ?? node;
  return node.closest(CHIP) ?? node.closest(INDICATOR) ?? node;
}

function boxOf(rect: DOMRect): FractureBox {
  return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
}

type PropertyTrack = { key: string; before: string; after: string; start: number; end: number; discrete?: boolean };
function runTracks(node: Element, tracks: PropertyTrack[]) {
  if (!tracks.length) return;
  const delay = Math.min(...tracks.map(x => x.start));
  const end = Math.max(...tracks.map(x => x.end));
  const duration = Math.max(1, end - delay);
  // One WAAPI timeline per live node, even with independent surface, ink
  // and border tracks. Sparse keyframes preserve the timings per property.
  const frames = new Map<number, Keyframe>();
  const add = (t: number, key: string, val: string) => {
    const offset = Math.max(0, Math.min(1, (t - delay) / duration));
    const frame = frames.get(offset) ?? { offset };
    frame[key] = val;
    frames.set(offset, frame);
  };
  for (const track of tracks) {
    const { key, before, after, start, end } = track;
    add(delay, key, before);
    if (track.discrete) add(Math.max(start, end - 1), key, before);
    else add(start, key, before);
    add(end, key, after);
    add(end, key, after);
  }
  const effect = new KeyframeEffect(node,
    [...frames.values()].sort((a, b) => (a.offset ?? 0) - (b.offset ?? 0)), {
      delay, duration, fill: "both", easing: "linear",
    });
  const animation = new Animation(effect, document.timeline);
  return { animation, end };
}

function applySpatial(
  record: RecordPaint, phases: Phase[], contact: FracturePoint, tracks: PropertyTrack[],
  cleanup: { at: number; restore: () => void }[], allowBorderArea: boolean,
) {
  const { node, before, after } = record;
  const covered = new Set<string>();
  if (!initRadii() || record.page || !(node instanceof HTMLElement)) return covered;
  const surface = phases.find(x => x.layer === "surface");
  const ink = phases.find(x => x.layer === "ink");
  const border = phases.find(x => x.layer === "border");
  const colors = BORDER_KEYS.filter(key => before[key] && after[key]);
  const paintBorder = border && allowBorderArea && colors.length && colors.some(key => before[key] !== after[key]) &&
    colors.every(key => before[key] === before[colors[0]] && after[key] === after[colors[0]]);
  const paintInk = ink && before.color !== after.color && node.childElementCount === 0 &&
    !!node.firstChild && node.firstChild.nodeType === Node.TEXT_NODE &&
    Boolean(node.textContent?.trim()) && !node.matches("input,textarea,select,[contenteditable]");
  const paintSurface = surface && before.backgroundColor !== after.backgroundColor;
  if (!paintBorder && !paintInk && !paintSurface) return covered;

  const original: [string, string, string][] = [];
  const style = (key: string, value: string) => {
    original.push([key, node.style.getPropertyValue(key), node.style.getPropertyPriority(key)]);
    node.style.setProperty(key, value, "important");
  };
  const seed = localFracture(record.box, contact);
  const origin = `${seed.x.toFixed(1)}px ${seed.y.toFixed(1)}px`;
  const images: string[] = [], clips: string[] = [];
  const layer = (phase: Phase, oldColor: string, newColor: string, clip: string) => {
    const key = RADII[phase.layer];
    images.push(`radial-gradient(circle at ${origin}, ${newColor} calc(var(${key}) - 1px), ${oldColor} calc(var(${key}) + 1px))`);
    clips.push(clip);
    tracks.push({ key, before: "-3px", after: `${seed.radius.toFixed(1)}px`, start: phase.start, end: phase.end });
  };
  if (paintInk) { layer(ink, before.color, after.color, "text"); style("color", "transparent"); covered.add("color"); }
  if (paintBorder) {
    layer(border, before[colors[0]], after[colors[0]], "border-area");
    style("border-color", "transparent");
    for (const key of colors) covered.add(key);
  }
  // The themed fill goes underneath an existing artwork/gradient without
  // replacing it; the original geometry still clips both paint layers.
  const artwork = before.backgroundImage === after.backgroundImage && after.backgroundImage !== "none" ? after.backgroundImage : null;
  if (artwork) { images.push(artwork); clips.push("border-box"); }
  if (paintSurface) {
    layer(surface, before.backgroundColor, after.backgroundColor, "border-box");
    style("background-color", "transparent");
    covered.add("backgroundColor");
  }
  // An incompatible art change and a spatial paint stack cannot both own
  // background-image. Hold that artwork until this element finishes.
  if (!artwork && before.backgroundImage !== "none") { images.push(before.backgroundImage); clips.push("border-box"); }
  if (before.backgroundImage !== after.backgroundImage) covered.add("backgroundImage");
  style("background-image", images.join(", "));
  style("background-clip", clips.join(", "));
  style("background-origin", "border-box");
  cleanup.push({
    at: Math.max(...phases.map(p => p.end)),
    restore: () => {
      for (const [key, value, priority] of original.reverse()) {
        if (value) node.style.setProperty(key, value, priority);
        else node.style.removeProperty(key);
      }
    },
  });
  return covered;
}

export function changeThemeWithFracture(next: SiteTheme, point: FracturePoint, commit: () => void) {
  current?.();
  const root = document.documentElement, body = document.body;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  if (root.dataset.theme === next || motion.matches || root.dataset.motion === "off" || document.visibilityState === "hidden" ||
      typeof Element.prototype.animate !== "function" || !body || !innerWidth || !innerHeight) {
    commit();
    return;
  }
  const width = innerWidth, height = innerHeight;
  const { origin } = fractureBounds(point, width, height);
  const field = makeFractureField(origin, width, height);
  // The existing field still schedules element paint, without any visible
  // particles travelling over those elements.
  const started = performance.now();
  const railBoxes = new Map<Element, DOMRect>();
  const visibleCards = new Map<Element, boolean>();
  const samples: { node: Element; box: FractureBox; visible: FractureBox; page: boolean; before: Paint }[] = [];
  let nodes: Element[] | undefined;
  let index = 0, initialFrame = 0, work = 0, committed = false;
  const commitOnce = () => { if (!committed) { committed = true;commit(); } };
  const unsubscribePreparation = () => {
    cancelAnimationFrame(initialFrame);
    clearTimeout(work);
    window.removeEventListener("resize", abortPreparation);
    motion.removeEventListener("change", abortPreparation);
    document.removeEventListener("visibilitychange", abortPreparation);
  };
  const cancelPreparation = () => {
    unsubscribePreparation();
    if (current === cancelPreparation) current = undefined;
  };
  const abortPreparation = () => { cancelPreparation();commitOnce(); };
  const sample = (node: Element) => {
    const rail = node.closest(".rf-carousel");
    let clip: DOMRect | undefined;
    if (rail && rail !== node) {
      clip = railBoxes.get(rail) ?? rail.getBoundingClientRect();
      railBoxes.set(rail, clip);
      const card = node.closest(".rf-showcase-card,.cd");
      if (card) {
        let intersects = visibleCards.get(card);
        if (intersects === undefined) {
          const r = card.getBoundingClientRect();
          intersects = r.right > Math.max(0, clip.left) && r.bottom > Math.max(0, clip.top) &&
            r.left < Math.min(width, clip.right) && r.top < Math.min(height, clip.bottom);
          visibleCards.set(card, intersects);
        }
        if (!intersects) return;
      }
    }
    const rect = node.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.right <= 0 || rect.bottom <= 0 || rect.top >= height || rect.left >= width) return;
    const visible = {
      left: Math.max(0, clip?.left ?? 0, rect.left), top: Math.max(0, clip?.top ?? 0, rect.top),
      right: Math.min(width, clip?.right ?? width, rect.right), bottom: Math.min(height, clip?.bottom ?? height, rect.bottom),
    };
    if (visible.left < visible.right && visible.top < visible.bottom) {
      samples.push({ node, box: boxOf(rect), visible, before: readPaint(node), page: node === root || node === body || node.matches(PAGE) });
    }
  };
  const prepare = () => {
    const stop = performance.now() + 7;
    nodes ??= [...new Set([root, body, ...document.querySelectorAll(TARGETS)])];
    do { sample(nodes[index++]); } while (index < nodes.length && performance.now() < stop);
    if (index < nodes.length) work = window.setTimeout(prepare, 0);
    else {
      unsubscribePreparation();
      try { apply(); }
      catch {
        current?.();
        delete root.dataset.rfThemeMeasuring;
        delete root.dataset.themeFracture;
        for (const { node } of samples) node.removeAttribute("data-rf-theme-animating");
        commitOnce();
      }
    }
  };
  current = cancelPreparation;
  window.addEventListener("resize",abortPreparation,{once:true});
  motion.addEventListener("change",abortPreparation,{once:true});
  document.addEventListener("visibilitychange",abortPreparation,{once:true});
  initialFrame=requestAnimationFrame(()=>{work=window.setTimeout(prepare,0);});

  function apply() {
    root.dataset.themeFracture = next;
    // Disable ordinary hover/theme transitions while taking the destination
    // snapshot, otherwise computed styles may still report the old palette.
    root.dataset.rfThemeMeasuring = "";
    commitOnce();
    const records = samples.filter(r => r.node.isConnected).map(r => {
      const after = readPaint(r.node);
      const layers = LAYERS.filter(layer => keysFor(r.node, layer).some(key => r.before[key] && after[key] && r.before[key] !== after[key]));
      return { ...r, after, layers };
    }).filter(r => r.layers.length > 0);
    for (const { node } of records) node.setAttribute("data-rf-theme-animating", "");
    delete root.dataset.rfThemeMeasuring;
    // Flat background colors of the document shells live below the DOM while
    // the mask is active. Their artwork, borders and ink are never hoisted.
    const viewport = { left: 0, top: 0, right: width, bottom: height };
    const backdrops = records.filter(r => r.page && r.node !== root && r.node !== body &&
      r.before.backgroundColor !== r.after.backgroundColor);
    const backgrounds = [
      ...[root, body].map(node => {
        const before = samples.find(sample => sample.node === node)?.before.backgroundColor;
        const after = getComputedStyle(node).backgroundColor;
        return { box: viewport, before: before ?? after, after };
      }),
      ...backdrops.map(r => ({ box: r.visible, before: r.before.backgroundColor, after: r.after.backgroundColor })),
    ];

    const groups = new Map<Element, { layers: Set<FractureLayer>; visible: FractureBox }>();
    const byNode = new Map(samples.map(x => [x.node, x]));
    for (const record of records) {
      const owner = paintOwner(record.node);
      const group = groups.get(owner) ?? { layers: new Set(), visible: byNode.get(owner)?.visible ?? record.visible };
      for (const layer of record.layers) if (!(record.page && layer === "surface")) group.layers.add(layer);
      groups.set(owner, group);
    }
    // Cache SVG transforms before any per-element paint write invalidates styles.
    const svgTransforms = new Map<SVGGeometryElement, DOMMatrix>();
    for (const { node } of records) if (node instanceof SVGGeometryElement) {
      const transform = node.getScreenCTM();
      if (transform) svgTransforms.set(node, transform.inverse());
    }
    const elapsed = performance.now() - started;
    const schedules = new Map([...groups].map(([owner, group]) => {
      const contact = fractureContact(group.visible, origin, field);
      return [owner, { contact, phases: fractureTimeline([...group.layers], Math.max(0,contact.time * DURATION - elapsed)) }] as const;
    }));
    const lastElement = Math.max(Math.max(0,DURATION-elapsed), ...[...schedules.values()].flatMap(g => g.phases.map(p => p.end)));
    const pagePhase: Phase = { layer: "surface", start: lastElement + 56, end: lastElement + 360 };
    const duration = pagePhase.end;
    const allowBorderArea = CSS.supports("background-clip", "border-area");
    const active: Animation[] = [];
    const front = fractureFront(field, width, height, backgrounds);
    if (front) {
      for (const { node } of backdrops) node.setAttribute("data-rf-theme-backdrop", "");
      root.dataset.rfThemeBackdrop = "";
    }
    const playSvg: (() => void)[] = [];
    let svgDefs: SVGSVGElement | undefined;
    let svgSerial = 0;
    const ns = "http://www.w3.org/2000/svg";
    const svgNonce = Math.floor(performance.now() * 1000).toString(36);
    function svgReveal(record: RecordPaint, phase: Phase, key: string, point: FracturePoint) {
      const { node, before, after } = record;
      if (!(node instanceof SVGGeometryElement) || (key !== "fill" && key !== "stroke") ||
          !CSS.supports("color", before[key]) || !CSS.supports("color", after[key])) return false;
      const matrix = svgTransforms.get(node);
      if (!matrix || ![matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f].every(Number.isFinite)) return false;
      const animate = document.createElementNS(ns, "animate");
      if (typeof animate.beginElementAt !== "function") return false;
      if (!svgDefs) {
        svgDefs = document.createElementNS(ns, "svg");
        svgDefs.setAttribute("aria-hidden", "true");
        svgDefs.setAttribute("style", "position:fixed;width:0;height:0;pointer-events:none");
        svgDefs.append(document.createElementNS(ns, "defs"));
        body.append(svgDefs);
      }
      const gradient = document.createElementNS(ns, "radialGradient");
      const id = `rf-fr-${svgNonce}-${++svgSerial}`;
      gradient.id = id;
      gradient.setAttribute("gradientUnits", "userSpaceOnUse");
      gradient.setAttribute("gradientTransform", `matrix(${matrix.a} ${matrix.b} ${matrix.c} ${matrix.d} ${matrix.e} ${matrix.f})`);
      gradient.setAttribute("cx", String(point.x));gradient.setAttribute("cy", String(point.y));gradient.setAttribute("r", "0");
      for (const [offset,color] of [[0,after[key]],[.98,after[key]],[1,before[key]]] as const) {
        const stop = document.createElementNS(ns, "stop");
        stop.setAttribute("offset", String(offset));stop.setAttribute("stop-color",color);gradient.append(stop);
      }
      const radius = Math.hypot(
        Math.max(Math.abs(point.x-record.box.left),Math.abs(point.x-record.box.right)),
        Math.max(Math.abs(point.y-record.box.top),Math.abs(point.y-record.box.bottom))
      ) + 4;
      animate.setAttribute("attributeName","r");animate.setAttribute("begin","indefinite");
      animate.setAttribute("from","0.01");animate.setAttribute("to",String(radius));
      animate.setAttribute("dur",`${phase.end-phase.start}ms`);animate.setAttribute("fill","freeze");
      gradient.append(animate);svgDefs.firstElementChild?.append(gradient);
      playSvg.push(()=>animate.beginElementAt(phase.start/1000));
      const value=node.style.getPropertyValue(key),priority=node.style.getPropertyPriority(key);
      node.style.setProperty(key,`url(#${id})`,"important");
      inline.push({at:phase.end,restore:()=>{
        if(value)node.style.setProperty(key,value,priority);else node.style.removeProperty(key);
        gradient.remove();
      }});
      return true;
    }
    const inline: { at: number; restore: () => void }[] = [];
    let end = 0, nextInline = 0, inlineIndex = 0;
    const cancel = () => {
      clearTimeout(end);clearTimeout(nextInline);
      for (const a of active) a.cancel();
      while (inlineIndex < inline.length) inline[inlineIndex++].restore();
      front?.remove();
      delete root.dataset.rfThemeBackdrop;
      for (const { node } of backdrops) node.removeAttribute("data-rf-theme-backdrop");
      svgDefs?.remove();
      for (const { node } of records) node.removeAttribute("data-rf-theme-animating");
      delete root.dataset.themeFracture;
      window.removeEventListener("resize", cancel);
      motion.removeEventListener("change", cancel);
      document.removeEventListener("visibilitychange", cancel);
      if (current === cancel) current = undefined;
    };
    current = cancel;

    for (const record of records) {
      const { node, before, after, page } = record;
      const result = schedules.get(paintOwner(node));
      if (!result) continue;
      const phases = page && record.layers.includes("surface") ? [...result.phases, pagePhase] : result.phases;
      const tracks: PropertyTrack[] = [];
      const covered = applySpatial(record, phases, result.contact.point, tracks, inline, allowBorderArea);
      for (const phase of phases) {
        if (!record.layers.includes(phase.layer)) continue;
        for (const key of keysFor(node,phase.layer)) {
          if ((front && key === "backgroundColor" && backdrops.includes(record)) || covered.has(key) || !before[key] || !after[key] || before[key] === after[key]) continue;
          if (svgReveal(record,phase,key,result.contact.point)) continue;
          const isSide = BORDER_KEYS.includes(key);
          const side = isSide ? BORDER_KEYS.indexOf(key) : 0;
          const offset = isSide ? Math.round(((side - SIDES.indexOf(result.contact.side) + 4) % 4) * (phase.end - phase.start) * .1) : 0;
          tracks.push({ key, before: before[key], after: after[key], start: phase.start + offset,
            end: phase.end, discrete: key === "backgroundImage" });
        }
      }
      try {
        const motion = runTracks(node, tracks);
        if (motion) {
          active.push(motion.animation);
          inline.push({ at: motion.end + 4, restore: () => motion.animation.cancel() });
        }
      } catch { /* The semantic theme is already committed. */ }
    }
    const began = performance.now();
    front?.start(began, pagePhase.start, pagePhase.end);
    const timeline = document.timeline.currentTime;
    for (const animation of active) { if (timeline !== null) animation.startTime = timeline; else animation.play(); }
    for (const play of playSvg) play();
    inline.sort((a, b) => a.at - b.at);
    function releaseFinishedPaint() {
      const elapsed = performance.now() - began;
      while (inlineIndex < inline.length && inline[inlineIndex].at <= elapsed + 1) inline[inlineIndex++].restore();
      if (inlineIndex < inline.length) nextInline = window.setTimeout(releaseFinishedPaint, inline[inlineIndex].at - elapsed + 1);
    }
    releaseFinishedPaint();
    window.addEventListener("resize", cancel, { once: true });
    motion.addEventListener("change", cancel, { once: true });
    document.addEventListener("visibilitychange", cancel, { once: true });
    end = window.setTimeout(cancel, duration + 32);
  }
}
