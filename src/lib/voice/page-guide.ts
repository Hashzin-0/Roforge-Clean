import { chooseGuideResource, guideNormalize, guideResourcePath, type GuideRequest } from "./guide-contract";

export type GuideRect = () => DOMRect | null;
export type GuideRobot = { moveTo: (rect: GuideRect, signal: AbortSignal) => Promise<boolean> };
type Target = { element: Element; range?: Range; label: string };
const INTERACTIVE = 'button,a[href],summary,input:not([type="hidden"]),textarea,select,[role="button"],[role="link"],[role="tab"],[role="checkbox"],[role="switch"]';
const CARD = '[data-cinema-card],article,.rf-showcase-card,[role="article"]';
const IGNORE = 'script,style,noscript,svg,canvas,[hidden],[inert],[aria-hidden="true"],.sr-only,.roforge-voice-agent,[data-gui-guide-overlay],[contenteditable="true"],input[type="password"]';
const BLOCK = 'p,h1,h2,h3,h4,h5,h6,li,dt,dd,button,a,summary,label,div,section,article';
const reduceMotion = () => document.documentElement.dataset.motion === "off" ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function rendered(el: Element): boolean {
  if (!el.isConnected || el.closest(IGNORE)) return false;
  const style = getComputedStyle(el);
  return style.visibility !== "hidden" && style.display !== "none" && el.getClientRects().length > 0;
}
function labelOf(el: Element): string {
  const ref = el.getAttribute("aria-labelledby")?.split(/\s+/).map(id => document.getElementById(id)?.textContent ?? "").join(" ");
  return (el.getAttribute("aria-label") || ref || el.getAttribute("title") ||
    (el.matches("input,textarea,select") ? el.getAttribute("placeholder") || "" : el.textContent) || "")
    .replace(/\s+/g, " ").trim().slice(0, 160);
}
function semanticText(el: Element): string {
  const walker = document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  let node: Node | null, text = "";
  while ((node = walker.nextNode())) {
    if (!(node.parentElement?.closest('[aria-hidden="true"],svg,script,style'))) text += node.textContent ?? "";
  }
  return text;
}
function findScope(title?: string): Element | Document | null {
  if (!title) return document;
  const q = guideNormalize(title.replace(/^#/, ""));
  // Home uses section > .k > SectionTitle (not a heading). Match the
  // section's own label/id, not an arbitrary ancestor containing the phrase.
  const sections = [...document.querySelectorAll("section")].filter(section => {
    if (!rendered(section)) return false;
    const ownLabel = [...section.children].find(child => child.matches(".k,[data-guide-scope-label]"));
    const names = [section.getAttribute("aria-label"),section.id.replace(/[-_]/g," "),ownLabel ? semanticText(ownLabel) : ""];
    return names.some(name => !!name && guideNormalize(name) === q);
  });
  if (sections.length) return sections.length === 1 ? sections[0] : null;
  const headings = [...document.querySelectorAll("h1,h2,h3,h4")].filter(e =>
    rendered(e) && guideNormalize(semanticText(e)) === q);
  const scopes = [...new Set(headings.map(e => e.closest(CARD) ?? (e.tagName === "H1" ? e.closest("main") : e.closest("section"))).filter((e): e is Element => !!e))];
  return scopes.length === 1 ? scopes[0] : null;
}
// Normalize while retaining UTF-16 offsets, including accents and collapsed whitespace.
function normalizedOffsets(text: string): { text: string; starts: number[]; ends: number[] } {
  let out = "", pos = 0;
  const starts: number[] = [], ends: number[] = [];
  for (const char of text) {
    const end = pos + char.length;
    let n = char.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");
    if (!n && ends.length) ends[ends.length-1] = end;
    if (/\s/u.test(n)) n = " ";
    for (const unit of n) {
      if (unit === " " && (!out || out.endsWith(" "))) continue;
      out += unit;
      for (let i = 0; i < unit.length; i++) { starts.push(pos); ends.push(end); }
    }
    pos = end;
  }
  return { text:out, starts, ends };
}
function textTargets(scope: Element | Document, query: string): Target[] {
  const q = guideNormalize(query), groups = new Map<Element, Text[]>();
  if (!q) return [];
  const root = scope instanceof Document ? scope.body : scope;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node: Node | null, count = 0, chars = 0;
  while ((node = walker.nextNode()) && count++ < 12000 && chars < 250000) {
    const t = node as Text, parent = t.parentElement;
    if (!parent || parent.closest(IGNORE) || !t.data.length) continue;
    const block = parent.closest(BLOCK) ?? parent;
    const list = groups.get(block) ?? [];
    list.push(t); groups.set(block, list); chars += t.length;
  }
  const found: Target[] = [];
  for (const [block, nodes] of groups) {
    if (!rendered(block)) continue;
    const raw = nodes.map(n => n.data).join("");
    const norm = normalizedOffsets(raw);
    let at = 0;
    while ((at = norm.text.indexOf(q, at)) >= 0 && found.length < 100) {
      const word = (v:string | undefined) => !!v && /[\p{L}\p{N}_]/u.test(v);
      // A requested word should not mark a prefix of a different word.
      if ((word(q[0]) && word(norm.text[at-1])) ||
          (word(q[q.length-1]) && word(norm.text[at+q.length]))) { at += Math.max(q.length,1); continue; }
      const start = norm.starts[at], end = norm.ends[at + q.length - 1];
      let offset = 0, startNode: Text | undefined, endNode: Text | undefined, startOff = 0, endOff = 0;
      for (const t of nodes) {
        if (!startNode && start < offset + t.length) { startNode = t; startOff = start - offset; }
        if (end <= offset + t.length && end > offset) { endNode = t; endOff = end - offset; break; }
        offset += t.length;
      }
      if (startNode && endNode) {
        const range = document.createRange();
        range.setStart(startNode, startOff); range.setEnd(endNode, endOff);
        if (range.getClientRects().length) found.push({ element:block, range, label:query });
      }
      at += Math.max(q.length, 1);
    }
    if (found.length >= 100) break;
  }
  return found;
}
function findTargets(req: GuideRequest): Target[] {
  const scope = req.within ? findScope(req.within) : req.resourceKind ? document.querySelector("main[data-detail-kind]") : document;
  if (!scope) return [];
  const q = guideNormalize(req.query);
  if (req.kind === "text") return textTargets(scope, req.query);
  const selector = req.kind === "card" ? CARD : req.kind === "tab" ? '[role="tab"]' :
    req.kind === "input" ? 'input:not([type="hidden"]):not([type="password"]),textarea,select,[role="textbox"]' :
    req.kind === "link" ? 'a[href],[role="link"]' :
    req.kind === "button" ? 'button,a[href],summary,[role="button"],[role="link"]' : INTERACTIVE + "," + CARD;
  const elements = [...scope.querySelectorAll(selector)].filter(rendered);
  const matches = elements.map(element => {
    const label = labelOf(element), normalized = guideNormalize(label);
    const score = normalized === q ? 3 : normalized.includes(q) ? 2 : 0;
    return { element, label, score };
  }).filter(x => x.score > 0);
  const best = matches.reduce((max, x) => Math.max(max,x.score),0);
  const selected = matches.filter(x => x.score === best).map(({element,label}) => ({element,label}));
  if (!selected.length && req.kind === "auto") return textTargets(scope, req.query);
  return selected;
}
function rectOf(t: Target): DOMRect | null {
  if (!t.element.isConnected) return null;
  const r = t.range ? t.range.getBoundingClientRect() : t.element.getBoundingClientRect();
  return r.width > 0 && r.height > 0 ? r : null;
}
function inView(t: Target): boolean {
  const r=rectOf(t);
  if (!r) return false;
  const margin=6;
  let left=margin,top=margin,right=window.innerWidth-margin,bottom=window.innerHeight-margin;
  for(let el=t.element.parentElement;el&&el!==document.body;el=el.parentElement) {
    const style=getComputedStyle(el), box=el.getBoundingClientRect();
    if (/(auto|scroll|hidden|clip)/.test(style.overflowX)) {left=Math.max(left,box.left);right=Math.min(right,box.right);}
    if (/(auto|scroll|hidden|clip)/.test(style.overflowY)) {top=Math.max(top,box.top);bottom=Math.min(bottom,box.bottom);}
  }
  const header=document.querySelector<HTMLElement>(".site-layout-header")?.getBoundingClientRect();
  if(header&&header.top<=1&&header.bottom>0)top=Math.max(top,header.bottom+margin);
  const w=Math.max(0,Math.min(right,r.right)-Math.max(left,r.left));
  const h=Math.max(0,Math.min(bottom,r.bottom)-Math.max(top,r.top));
  // Fit small targets completely; large targets need their visible center area.
  return w>=Math.min(r.width,Math.max(0,right-left))*.95 &&
    h>=Math.min(r.height,Math.max(0,bottom-top))*.95 && w>0 && h>0;
}
function delay(ms: number, signal: AbortSignal): Promise<boolean> {
  return new Promise(resolve => {
    if (signal.aborted) { resolve(false); return; }
    const done = (ok: boolean) => { clearTimeout(timer); signal.removeEventListener("abort", abort); resolve(ok); };
    const abort = () => done(false);
    const timer = window.setTimeout(() => done(true), ms);
    signal.addEventListener("abort", abort, {once:true});
  });
}
async function waitFor<T>(read: () => T | null, signal: AbortSignal, ms: number): Promise<T | null> {
  const end = performance.now() + ms;
  do {
    if (signal.aborted) return null;
    const result = read(); if (result !== null) return result;
  } while (performance.now() < end && await delay(120, signal));
  return null;
}
const ENDPOINT: Record<NonNullable<GuideRequest["resourceKind"]>, string> = {
  skill:"/api/v3/catalog/skill", agent:"/api/v3/catalog/agent", mcp:"/api/v3/catalog/mcp",
  api:"/api/v3/catalog/api", assets:"/api/v3.5/assets", vault:"/api/v3/vaults", diretriz:"/api/v3/directives"
};
async function resourceRoute(req: GuideRequest, signal: AbortSignal): Promise<{path:string;title:string} | null> {
  if (!req.resourceKind || !req.resourceTitle) return null;
  const params = new URLSearchParams({q:req.resourceTitle.slice(0, 80)});
  const rows: unknown[] = [];
  if (req.resourceKind !== "diretriz") params.set("limit","100");
  // Catalog search is paginated. A match on the first page is not necessarily
  // unique; stop rather than guessing if the bounded search cannot finish.
  for (let page = 1; page <= 10; page++) {
    if (req.resourceKind !== "diretriz") params.set("page",String(page));
    const response = await fetch(ENDPOINT[req.resourceKind] + "?" + params, {signal, cache:"no-store"});
    if (!response.ok) return null;
    const body: unknown = await response.json();
    if (!body || typeof body !== "object") return null;
    const data = body as Record<string,unknown>;
    if (!Array.isArray(data.data)) return null;
    rows.push(...data.data);
    if (req.resourceKind === "diretriz") break;
    const meta = data.meta && typeof data.meta === "object" ? data.meta as Record<string,unknown> : null;
    if (!meta || !("nextPage" in meta)) return null;
    if (meta.nextPage === null) break;
    if (meta.nextPage !== page + 1 || page === 10) return null;
  }
  const row = chooseGuideResource(rows,req.resourceTitle);
  const path = guideResourcePath(req.resourceKind,row);
  return path && typeof row?.title === "string" ? {path,title:row.title} : null;
}
function overlay(targets: Target[], signal: AbortSignal): void {
  const host = document.createElement("div");
  host.dataset.guiGuideOverlay = "";
  host.setAttribute("aria-hidden","true");
  Object.assign(host.style,{position:"fixed",inset:"0",pointerEvents:"none",zIndex:"124",overflow:"hidden"});
  document.body.append(host);
  const entries: {target:Target; marks:HTMLElement[]}[] = [];
  let frame = 0, stopped = false;
  const draw = () => {
    frame = 0;
    if (stopped) return;
    for (const entry of entries) {
      const t = entry.target;
      const rects = !t.element.isConnected ? [] : t.range ? [...t.range.getClientRects()] :
        [t.element.getBoundingClientRect()];
      const contour = !t.range ? t.element.querySelector<SVGSVGElement>("svg.rf-showcase-outline") : null;
      const contourPath = contour?.querySelector<SVGPathElement>(".rf-showcase-card-contour")?.getAttribute("d");
      const viewBox = contour?.getAttribute("viewBox");
      for (let i = 0; i < Math.max(rects.length, entry.marks.length); i++) {
        let mark = entry.marks[i];
        if (!mark) {
          mark = document.createElement("div"); entry.marks.push(mark); host.append(mark);
          Object.assign(mark.style,{position:"absolute",pointerEvents:"none",boxSizing:"border-box"});
          if (contourPath && viewBox) {
            const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
            svg.setAttribute("viewBox",viewBox); svg.setAttribute("preserveAspectRatio","none");
            const path = document.createElementNS(svg.namespaceURI,"path");
            path.setAttribute("d",contourPath); path.setAttribute("fill","none");
            path.setAttribute("stroke","#ffc16a"); path.setAttribute("stroke-width","3");
            path.setAttribute("vector-effect","non-scaling-stroke");
            svg.append(path); Object.assign(svg.style,{width:"100%",height:"100%",overflow:"visible",filter:"drop-shadow(0 0 5px #ff8a31)"});
            mark.append(svg);
          }
        }
        const r = rects[i];
        if (!r || r.width <= 0 || r.height <= 0) { mark.style.display = "none"; continue; }
        const pad = t.range ? 2 : 0;
        const style = getComputedStyle(t.element);
        if (!t.range && !contourPath) {
          // Match the component's own CSS geometry where it is exposed.
          for (const key of ["corner-shape","border-shape","clip-path"]) {
            const value = style.getPropertyValue(key);
            if (value) mark.style.setProperty(key,value);
          }
        }
        Object.assign(mark.style,{display:"block",left:(r.left-pad)+"px",top:(r.top-pad)+"px",
          width:(r.width+pad*2)+"px",height:(r.height+pad*2)+"px",
          borderRadius:t.range ? "3px" : style.borderRadius,
          background:t.range ? "rgba(255,171,54,.30)" : "transparent",
          border:contourPath && viewBox ? "none" : t.range ? "none" : "2px solid #ffc16a",
          boxShadow:contourPath && viewBox ? "none" : t.range ? "0 0 8px rgba(255,151,40,.48)" : "0 0 8px rgba(255,151,40,.7), inset 0 0 5px rgba(255,151,40,.35)"
        });
      }
    }
  };
  for (const target of targets) entries.push({target,marks:[]});
  const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
  const stop = () => {
    stopped = true; cancelAnimationFrame(frame); clearTimeout(timer); host.remove();
    window.removeEventListener("scroll",schedule,true); window.removeEventListener("resize",schedule);
    signal.removeEventListener("abort",stop); observer?.disconnect();
  };
  const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
  for (const t of targets) observer?.observe(t.element);
  const timer = window.setTimeout(stop,12000);
  window.addEventListener("scroll",schedule,true); window.addEventListener("resize",schedule);
  signal.addEventListener("abort",stop,{once:true});
  if (signal.aborted) stop(); else draw();
}
/** The only side effects are internal navigation, scrolling and an ephemeral visual marker. */
export async function guidePageElement(req: GuideRequest, navigate: (path:string) => void,
    robot: () => GuideRobot | null, signal: AbortSignal): Promise<Record<string,unknown>> {
  try {
    let expectedTitle: string | undefined;
    if (req.resourceKind) {
      const resource = await resourceRoute(req,signal);
      if (!resource) return {error:"Não encontrei um recurso único com esse nome. Peça o título exato."};
      expectedTitle = resource.title;
      const {path} = resource;
      if (location.pathname !== path) navigate(path);
      const arrived = await waitFor(() => location.pathname === path ? true : null,signal,8000);
      if (!arrived) return {error:"A navegação foi interrompida ou não terminou."};
    }
    let dirty = true, cached: Target[] | null = null;
    const observer = new MutationObserver(() => { dirty = true; });
    observer.observe(document.body,{subtree:true,childList:true,characterData:true});
    let targets: Target[] | null;
    try { targets = await waitFor(() => {
      if (!dirty) return cached;
      dirty = false;
      // Next may change the URL before the new detail has painted. Never guide
      // to a similarly named control on the previous page.
      if (req.resourceTitle) {
        const detail = document.querySelector("main[data-detail-kind]");
        const title = detail?.querySelector("h1");
        if (!detail || !title || guideNormalize(title.textContent ?? "") !== guideNormalize(expectedTitle ?? req.resourceTitle)) return null;
      }
      const found = findTargets(req);
      cached = found.length ? found : null;
      return cached;
    },signal,6000); } finally { observer.disconnect(); }
    if (!targets) return {error:"Não encontrei esse elemento na página atual."};
    const occurrence = req.occurrence;
    if (occurrence && occurrence > targets.length) return {error:"A ocorrência solicitada não existe.",count:targets.length};
    if (!occurrence && req.kind !== "text" && targets.length > 1)
      return {error:"Há mais de um elemento com esse nome. Especifique a seção ou a ocorrência.",count:targets.length};
    const selected = occurrence ? [targets[occurrence-1]] : req.kind === "text" ? targets.slice(0,30) : [targets[0]];
    const first = selected[0];
    const r = rectOf(first);
    if (!r) return {error:"O elemento deixou de estar disponível."};
    if (!inView(first)) {
      const behavior = reduceMotion() ? "instant" : "smooth";
      if (first.range) {
        // Scroll the actual text range, not a possibly very tall parent.
        for (let parent = first.element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
          const style = getComputedStyle(parent), r = rectOf(first), box = parent.getBoundingClientRect();
          if (r && /(auto|scroll)/.test(style.overflowY) && parent.scrollHeight > parent.clientHeight)
            parent.scrollBy({top:r.top+r.height/2-box.top-box.height/2,behavior});
        }
        const r = rectOf(first);
        if (r) window.scrollBy({top:r.top+r.height/2-window.innerHeight/2,behavior});
      } else first.element.scrollIntoView({behavior,block:"center",inline:"nearest"});
      const started = performance.now();
      let previous = "", stable = 0;
      while (!signal.aborted && performance.now()-started < 1800) {
        if (!await delay(50,signal)) break;
        const next = rectOf(first), key = next ? Math.round(next.top)+":"+Math.round(next.left) : "";
        stable = key && key === previous ? stable+1 : 0; previous = key;
        if (stable >= 3 && inView(first)) break;
      }
    }
    if (signal.aborted || !inView(first)) return {error:"A indicação foi interrompida."};
    const mover = await waitFor(robot,signal,1500);
    if (!mover || !await mover.moveTo(() => rectOf(first),signal) || signal.aborted)
      return {error:"O movimento do Gui foi interrompido."};
    if (!rectOf(first)) return {error:"O elemento deixou de estar disponível."};
    overlay(selected,signal);
    return {ok:true,arrived:true,label:first.label,highlighted:selected.length};
  } catch {
    return {error:signal.aborted ? "Indicação interrompida." : "Não foi possível localizar o elemento agora."};
  }
}
