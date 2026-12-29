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
const BORDER_KEYS = ["borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor"] as const;
const PAINT_ONLY = {
  svg: { ...PROP, border: [...PROP.border, "stroke"], ink: PROP.ink.filter(key => key !== "stroke") },
  lip: { ...PROP, surface: [...PROP.surface, "fill"], ink: PROP.ink.filter(key => key !== "fill") },
} as const;
type PaintKeys = Record<FractureLayer, readonly string[]>;
type Paint = Record<string, string>;
type Sample = { node: Element; box: FractureBox; visible: FractureBox; before: Paint; page: boolean };
type RecordPaint = Sample & { after: Paint; layers: FractureLayer[]; keys: PaintKeys; owner: Element };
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

function hasOwnText(node: Element) {
  for (let child = node.firstChild; child; child = child.nextSibling) {
    if (child.nodeType === Node.TEXT_NODE && child.nodeValue?.trim()) return true;
  }
  return false;
}

function readPaint(node: Element): Paint {
  const style = getComputedStyle(node);
  const paint: Paint = {
    backgroundColor: style.backgroundColor,
    backgroundImage: style.backgroundImage,
    boxShadow: style.boxShadow,
  };
  // Check visible paint ownership first; don't animate inherited defaults on
  // every child, or run a border animation for a border that is not drawn.
  if (parseFloat(style.borderTopWidth) > 0 && style.borderTopStyle !== "none") paint.borderTopColor = style.borderTopColor;
  if (parseFloat(style.borderRightWidth) > 0 && style.borderRightStyle !== "none") paint.borderRightColor = style.borderRightColor;
  if (parseFloat(style.borderBottomWidth) > 0 && style.borderBottomStyle !== "none") paint.borderBottomColor = style.borderBottomColor;
  if (parseFloat(style.borderLeftWidth) > 0 && style.borderLeftStyle !== "none") paint.borderLeftColor = style.borderLeftColor;
  if (style.outlineStyle !== "none") paint.outlineColor = style.outlineColor;
  const caret = node.matches("input,textarea");
  if (node instanceof HTMLElement && (caret || node.matches("button,select") || hasOwnText(node))) {
    paint.color = style.color;
    const textShadow = style.textShadow;
    if (textShadow !== "none") paint.textShadow = textShadow;
  }
  if (caret || node.hasAttribute("contenteditable")) paint.caretColor = style.caretColor;
  if (node instanceof SVGElement) {
    const fill = style.fill, stroke = style.stroke;
    if (fill !== "none") paint.fill = fill;
    if (stroke !== "none") paint.stroke = stroke;
  }
  return paint;
}

function paintKeys(node: Element): PaintKeys {
  if (node.matches(SVG_BORDER)) {
    // The lip's fill may still be classified as surface on a dual-role node.
    return node.matches(".rf-header-contour-lip-fill") ? SVG_LIP_KEYS : PAINT_ONLY.svg;
  }
  return node.matches(".rf-header-contour-lip-fill") ? PAINT_ONLY.lip : PROP;
}
const SVG_LIP_KEYS = { ...PAINT_ONLY.svg, surface: PAINT_ONLY.lip.surface };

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
  let delay = Infinity, end = -Infinity;
  for (const track of tracks) {
    delay = Math.min(delay, track.start);
    end = Math.max(end, track.end);
  }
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
  if (record.page || !(node instanceof HTMLElement) || !initRadii()) return;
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
  if (!paintBorder && !paintInk && !paintSurface) return;

  const covered = new Set<string>();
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
  const railBoxes = new Map<Element, FractureBox | null>();
  const visibleCards = new Map<Element, boolean>();
  const samples: Sample[] = [];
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
    let clip: FractureBox | null | undefined, rect: DOMRect | undefined;
    if (rail && rail !== node) {
      clip = railBoxes.get(rail);
      if (clip === undefined) {
        const r = rail.getBoundingClientRect();
        const bounds = {
          left: Math.max(0, r.left), top: Math.max(0, r.top),
          right: Math.min(width, r.right), bottom: Math.min(height, r.bottom),
        };
        clip = bounds.left < bounds.right && bounds.top < bounds.bottom ? bounds : null;
        railBoxes.set(rail, clip);
      }
      // No descendant of a fully clipped rail can contribute visible paint
      // under the existing clip rule, even if it has its own transform.
      if (!clip) return;
      const card = node.closest(".rf-showcase-card,.cd");
      if (card) {
        let intersects = visibleCards.get(card);
        if (intersects === undefined) {
          const r = card.getBoundingClientRect();
          if (card === node) rect = r;
          intersects = r.right > clip.left && r.bottom > clip.top &&
            r.left < clip.right && r.top < clip.bottom;
          visibleCards.set(card, intersects);
        }
        if (!intersects) return;
      }
    }
    rect ??= node.getBoundingClientRect();
    if (!rect.width || !rect.height || rect.right <= 0 || rect.bottom <= 0 || rect.top >= height || rect.left >= width) return;
    const visible = {
      left: Math.max(clip?.left ?? 0, rect.left), top: Math.max(clip?.top ?? 0, rect.top),
      right: Math.min(clip?.right ?? width, rect.right), bottom: Math.min(clip?.bottom ?? height, rect.bottom),
    };
    if (visible.left < visible.right && visible.top < visible.bottom) {
      samples.push({ node, box: boxOf(rect), visible, before: readPaint(node), page: node === root || node === body || node.matches(PAGE) });
    }
  };
  const prepare = () => {
    const stop = performance.now() + 7;
    if (!nodes) {
      nodes = [root, body];
      // querySelectorAll deduplicates matches. The two explicit shells may
      // also match by class, so keep their leading positions only.
      for (const node of document.querySelectorAll(TARGETS)) {
        if (node !== root && node !== body) nodes.push(node);
      }
    }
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
    const records: RecordPaint[] = [];
    const byNode = new Map<Element, Sample>();
    const groups = new Map<Element, { layers: Set<FractureLayer>; visible: FractureBox }>();
    const viewport = { left: 0, top: 0, right: width, bottom: height };
    const shellPaint = new Map<Element, string>();
    const backdrops = new Set<RecordPaint>();
    for (const sample of samples) byNode.set(sample.node, sample);
    for (const sample of samples) {
      const { node, before, visible, page } = sample;
      if (!node.isConnected) continue;
      const after = readPaint(node);
      if (node === root || node === body) {
        shellPaint.set(node, after.backgroundColor);
      }
      const keys = paintKeys(node);
      const layers = LAYERS.filter(layer => keys[layer].some(key => before[key] && after[key] && before[key] !== after[key]));
      if (!layers.length) continue;
      const owner = paintOwner(node);
      const record = { ...sample, after, layers, keys, owner };
      records.push(record);
      if (page && node !== root && node !== body && before.backgroundColor !== after.backgroundColor) {
        backdrops.add(record);
      }
      let group = groups.get(owner);
      if (!group) {
        group = { layers: new Set(), visible: byNode.get(owner)?.visible ?? visible };
        groups.set(owner, group);
      }
      for (const layer of layers) if (!(page && layer === "surface")) group.layers.add(layer);
    }
    const backgrounds = [root, body].map(node => {
      const after = shellPaint.get(node) ?? getComputedStyle(node).backgroundColor;
      return { box: viewport, before: byNode.get(node)?.before.backgroundColor ?? after, after };
    });
    // Flat background colors of the document shells live below the DOM while
    // the mask is active. Their artwork, borders and ink are never hoisted.
    for (const { visible: box, before, after } of backdrops) {
      backgrounds.push({ box, before: before.backgroundColor, after: after.backgroundColor });
    }
    for (const { node } of records) node.setAttribute("data-rf-theme-animating", "");
    delete root.dataset.rfThemeMeasuring;

    // Cache SVG transforms before any per-element paint write invalidates styles.
    const svgTransforms = new Map<SVGGeometryElement, DOMMatrix>();
    for (const { node } of records) if (node instanceof SVGGeometryElement) {
      const transform = node.getScreenCTM();
      if (transform) svgTransforms.set(node, transform.inverse());
    }
    const elapsed = performance.now() - started;
    const schedules = new Map<Element, { contact: ReturnType<typeof fractureContact>; phases: Phase[] }>();
    let lastElement = Math.max(0, DURATION - elapsed);
    // Distinct owners can share identical clipped bounds. Only the contact
    // is cached here: each owner still draws its own speeds and layer order.
    const contacts = new Map<string, ReturnType<typeof fractureContact>>();
    for (const [owner, group] of groups) {
      const { left, top, right, bottom } = group.visible;
      const key = `${left},${top},${right},${bottom}`;
      let contact = contacts.get(key);
      if (!contact) {
        contact = fractureContact(group.visible, origin, field);
        contacts.set(key, contact);
      }
      const phases = fractureTimeline([...group.layers], Math.max(0, contact.time * DURATION - elapsed));
      schedules.set(owner, { contact, phases });
      for (const phase of phases) lastElement = Math.max(lastElement, phase.end);
    }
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
    const svgColors = new Map<string, boolean>();
    function isSvgColor(value: string) {
      let supported = svgColors.get(value);
      if (supported === undefined) {
        supported = CSS.supports("color", value);
        svgColors.set(value, supported);
      }
      return supported;
    }
    function svgReveal(record: RecordPaint, phase: Phase, key: string, point: FracturePoint) {
      const { node, before, after } = record;
      if (!(node instanceof SVGGeometryElement) || (key !== "fill" && key !== "stroke") ||
          !isSvgColor(before[key]) || !isSvgColor(after[key])) return false;
      const matrix = svgTransforms.get(node);
      if (!matrix || ![matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f].every(Number.isFinite)) return false;
      const animate = document.createElementNS(ns, "animate");
      if (typeof animate.beginElementAt !== "function") return false;
      if (!svgDefs) {
        svgDefs = document.createElementNS(ns, "svg");
        svgDefs.setAttribute("aria-hidden", "true");
        svgDefs.setAttribute("style", "position:fixed;width:0;height:0;pointer-events:none");
        svgDefs.append(document.createElementNS(ns, "defs"));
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
      const { node, before, after, page, keys, owner } = record;
      const result = schedules.get(owner);
      if (!result) continue;
      const phases = page && record.layers.includes("surface") ? [...result.phases, pagePhase] : result.phases;
      const tracks: PropertyTrack[] = [];
      const covered = applySpatial(record, phases, result.contact.point, tracks, inline, allowBorderArea);
      const paintsBackdrop = front && backdrops.has(record);
      const contactSide = SIDES.indexOf(result.contact.side);
      for (const phase of phases) {
        if (!record.layers.includes(phase.layer)) continue;
        for (const key of keys[phase.layer]) {
          if ((paintsBackdrop && key === "backgroundColor") || covered?.has(key) || !before[key] || !after[key] || before[key] === after[key]) continue;
          if (svgReveal(record,phase,key,result.contact.point)) continue;
          const side = BORDER_KEYS.indexOf(key as typeof BORDER_KEYS[number]);
          const offset = side >= 0 ? Math.round(((side - contactSide + 4) % 4) * (phase.end - phase.start) * .1) : 0;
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
    if (svgDefs) body.append(svgDefs);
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
