"use client";

import { useEffect, useRef, useState, type PointerEvent, type KeyboardEvent } from "react";
import type { GraphicMaskPath } from "@/lib/ui/graphic-mask-path";
import { maskPathSvg } from "@/lib/ui/graphic-mask-path";

type SelectedPoint = { contour: number; index: number };
const clamp = (number: number) => Math.min(1, Math.max(0, number));

function modifyPoint(path: GraphicMaskPath, point: SelectedPoint, x: number, y: number): GraphicMaskPath {
  const update = (item: GraphicMaskPath["points"][number]) => ({ ...item, x: clamp(x), y: clamp(y) });
  if (point.contour === -1) {
    return { ...path, points: path.points.map((item,index) => index === point.index ? update(item) : item) };
  }
  return { ...path, contours: path.contours.map((contour,index) => index === point.contour
    ? contour.map((item,i) => i === point.index ? update(item) : item) : contour) };
}

export function GraphicMaskEditor({ path, onChange }: {
  path: GraphicMaskPath;
  onChange: (path: GraphicMaskPath) => void;
}) {
  const [draft, setDraft] = useState(path);
  const [selected, setSelected] = useState<SelectedPoint | null>(null);
  const draftRef = useRef(path);
  const dragging = useRef<{ pointerId: number; point: SelectedPoint } | null>(null);
  const dirty = useRef(false);
  const svgRef = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (dragging.current) return;
    setDraft(path); draftRef.current = path;
  }, [path]);

  function start(event: PointerEvent<SVGCircleElement>, point: SelectedPoint) {
    event.preventDefault();
    event.stopPropagation();
    setSelected(point);
    dragging.current = { pointerId: event.pointerId, point };
    dirty.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<SVGSVGElement>) {
    const drag = dragging.current;
    if (!drag || drag.pointerId !== event.pointerId || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const next = modifyPoint(draftRef.current, drag.point,
      (event.clientX-rect.left) / rect.width, (event.clientY-rect.top) / rect.height);
    draftRef.current = next;
    dirty.current = true;
    setDraft(next);
  }
  function end(event: PointerEvent<SVGSVGElement>) {
    if (dragging.current?.pointerId !== event.pointerId) return;
    dragging.current = null;
    if (dirty.current) onChange(draftRef.current);
    dirty.current = false;
  }
  function keyboard(event: KeyboardEvent<SVGSVGElement>) {
    if (!selected || !["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const points = selected.contour === -1 ? draftRef.current.points : draftRef.current.contours[selected.contour];
    const point = points?.[selected.index];
    if (!point) return;
    const step = event.shiftKey ? 0.01 : 0.001;
    const x = point.x + (event.key === "ArrowRight" ? step : event.key === "ArrowLeft" ? -step : 0);
    const y = point.y + (event.key === "ArrowDown" ? step : event.key === "ArrowUp" ? -step : 0);
    const next = modifyPoint(draftRef.current,selected,x,y);
    draftRef.current = next; setDraft(next); onChange(next);
  }
  const handles = [
    ...draft.points.map((point,index)=>({ point, contour:-1, index })),
    ...draft.contours.flatMap((contour,c) => contour.map((point,index)=>({point,contour:c,index})))
  ];
  return <svg ref={svgRef} width="100%" height="200" viewBox="0 0 1000 1000"
    preserveAspectRatio="none" role="application" tabIndex={0}
    aria-label="Editar máscara gráfica: arraste os vértices ou selecione um e use as setas"
    style={{ touchAction:"none", background:"repeating-conic-gradient(#29352d 0% 25%, #1b241e 0% 50%) 0 0/24px 24px", borderRadius:10,
      outlineColor:"var(--color-primary,#a7dd8d)" }}
    onPointerMove={move} onPointerUp={end} onPointerCancel={() => {
      dragging.current=null; dirty.current=false; draftRef.current=path; setDraft(path);
    }} onKeyDown={keyboard}>
    <path d={maskPathSvg(draft,1000,1000)} fill="rgba(143,220,136,.26)"
      fillRule="evenodd" stroke="#b6e6a9" strokeWidth="5" strokeLinejoin="round"
      vectorEffect="non-scaling-stroke" />
    {handles.map(({point,contour,index}) => {
      const active = selected?.contour===contour && selected.index===index;
      return <circle key={contour+":"+index} cx={point.x*1000} cy={point.y*1000}
        r={active?14:10} fill={contour===-1 ? "#b5e6aa" : "#87c7ff"}
        stroke={active?"#ffffff":"#1b251d"} strokeWidth={active?5:4}
        onPointerDown={event=>start(event,{contour,index})} />;
    })}
  </svg>;
}
