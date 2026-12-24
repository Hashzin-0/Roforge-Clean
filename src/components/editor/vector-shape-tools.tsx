"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import {
  ArrowRight, Blend, Circle, Diamond, Hexagon, MousePointer2, Palette, Pentagon,
  Pencil, Plus, Scissors, Square, Star, Triangle
} from "lucide-react";
import type { VectorShape } from "@/lib/ui/schema";
import { buildVectorPath } from "@/lib/ui/vector-geometry";
import { moveVectorControl, type VectorControlKind } from "@/lib/ui/vector-control-edit";

export type VectorShapeTool =
  | "select" | "edit" | "rect" | "ellipse" | "triangle" | "trapezoid"
  | "parallelogram" | "diamond" | "pentagon" | "hexagon" | "octagon"
  | "star" | "arrow" | "chevron" | "line" | "freeform" | "path";

export type VectorShapeBounds = { left: number; top: number; width: number; height: number };
type Point = VectorShape["points"][number];
type DrawingTool = Exclude<VectorShapeTool, "select" | "edit">;
type Draft = { tool: DrawingTool; points: Point[]; current: Point; start: Point; activeIndex: number | null; dragOrigin: Point | null };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const fillColor = "#9fc875";
const strokeColor = "#d8edc1";

const toolButtons: Array<{ id: VectorShapeTool; label: string; icon: ReactNode }> = [
  { id: "select", label: "Selecionar", icon: <MousePointer2 size={14} /> },
  { id: "edit", label: "Editar vértices e arestas", icon: <Scissors size={14} /> },
  { id: "rect", label: "Retângulo", icon: <Square size={14} /> },
  { id: "ellipse", label: "Elipse", icon: <Circle size={14} /> },
  { id: "triangle", label: "Triângulo", icon: <Triangle size={14} /> },
  { id: "trapezoid", label: "Trapézio", icon: <Pentagon size={14} /> },
  { id: "parallelogram", label: "Paralelogramo", icon: <Blend size={14} /> },
  { id: "diamond", label: "Quadrado inclinado", icon: <Diamond size={14} /> },
  { id: "pentagon", label: "Pentágono", icon: <Pentagon size={14} /> },
  { id: "hexagon", label: "Hexágono", icon: <Hexagon size={14} /> },
  { id: "octagon", label: "Octógono", icon: <Hexagon size={14} /> },
  { id: "star", label: "Estrela", icon: <Star size={14} /> },
  { id: "arrow", label: "Seta", icon: <ArrowRight size={14} /> },
  { id: "chevron", label: "Chevron", icon: <Triangle size={14} /> },
  { id: "line", label: "Reta vetorial", icon: <ArrowRight size={14} /> },
  { id: "freeform", label: "Desenho livre", icon: <Pencil size={14} /> },
  { id: "path", label: "Caneta: pontos e curvas", icon: <Palette size={14} /> }
];

const modifierButtons = [
  { id: "UIGradient", label: "Adicionar gradiente", icon: <Blend size={14} /> },
  { id: "UIStroke", label: "Adicionar contorno", icon: <Square size={14} /> },
  { id: "UICorner", label: "Adicionar cantos arredondados", icon: <Circle size={14} /> },
  { id: "UIShadow", label: "Adicionar sombra", icon: <Palette size={14} /> }
] as const;

export function VectorShapeToolbar({ activeTool, onChange, onAddModifier, canAddModifier = true }: {
  activeTool: VectorShapeTool;
  onChange: (tool: VectorShapeTool) => void;
  onAddModifier: (className: "UIGradient" | "UIStroke" | "UICorner" | "UIShadow") => void;
  canAddModifier?: boolean;
}) {
  return <div className="roforge-vector-toolbar" aria-label="Ferramentas de desenho e estilo">
    <div className="roforge-vector-tools" aria-label="Formas e vetores">
      {toolButtons.map((tool) => (
        <button key={tool.id} type="button" title={tool.label} aria-label={tool.label}
          className={activeTool === tool.id ? "tool-active" : ""}
          aria-pressed={activeTool === tool.id} onClick={() => onChange(tool.id)}>
          {tool.icon}
        </button>
      ))}
    </div>
    <span className="roforge-vector-toolbar-divider" />
    <div className="roforge-vector-tools roforge-modifier-tools" aria-label="Modificadores Roblox">
      {modifierButtons.map((modifier) => (
        <button key={modifier.id} type="button" title={modifier.label} aria-label={modifier.label}
          disabled={!canAddModifier} onClick={() => onAddModifier(modifier.id)}>
          {modifier.icon}
        </button>
      ))}
    </div>
  </div>;
}

function getBounds(points: Point[]): VectorShapeBounds {
  const xs = points.flatMap((point) => [point.x, point.inHandle?.x, point.outHandle?.x].filter((value): value is number => value !== undefined));
  const ys = points.flatMap((point) => [point.y, point.inHandle?.y, point.outHandle?.y].filter((value): value is number => value !== undefined));
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  return { left, top, width: Math.max(8, Math.max(...xs) - left), height: Math.max(8, Math.max(...ys) - top) };
}

function normalizePoint(point: Point, bounds: VectorShapeBounds): Point {
  const result: Point = {
    x: clamp((point.x - bounds.left) / bounds.width, 0, 1),
    y: clamp((point.y - bounds.top) / bounds.height, 0, 1)
  };
  if (point.inHandle) result.inHandle = {
    x: clamp((point.inHandle.x - bounds.left) / bounds.width, 0, 1),
    y: clamp((point.inHandle.y - bounds.top) / bounds.height, 0, 1)
  };
  if (point.outHandle) result.outHandle = {
    x: clamp((point.outHandle.x - bounds.left) / bounds.width, 0, 1),
    y: clamp((point.outHandle.y - bounds.top) / bounds.height, 0, 1)
  };
  return result;
}

function regularPoints(sides: number, innerRatio = 1): Point[] {
  return Array.from({ length: sides * (innerRatio < 1 ? 2 : 1) }, (_, index) => {
    const count = sides * (innerRatio < 1 ? 2 : 1);
    const angle = -Math.PI / 2 + (index / count) * Math.PI * 2;
    const radius = innerRatio < 1 && index % 2 === 1 ? innerRatio : 1;
    return { x: 0.5 + Math.cos(angle) * 0.5 * radius, y: 0.5 + Math.sin(angle) * 0.5 * radius };
  });
}

function presetPoints(tool: DrawingTool): Point[] {
  switch (tool) {
    case "ellipse":
      return Array.from({ length: 48 }, (_, index) => {
        const angle = (index / 48) * Math.PI * 2;
        return { x: 0.5 + Math.cos(angle) * 0.5, y: 0.5 + Math.sin(angle) * 0.5 };
      });
    case "triangle": return [{ x: 0.5, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
    case "trapezoid": return [{ x: 0.2, y: 0 }, { x: 0.8, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
    case "parallelogram": return [{ x: 0.25, y: 0 }, { x: 1, y: 0 }, { x: 0.75, y: 1 }, { x: 0, y: 1 }];
    case "diamond": return [{ x: 0.5, y: 0 }, { x: 1, y: 0.5 }, { x: 0.5, y: 1 }, { x: 0, y: 0.5 }];
    case "pentagon": return regularPoints(5);
    case "hexagon": return regularPoints(6);
    case "octagon": return regularPoints(8);
    case "star": return regularPoints(5, 0.42);
    case "arrow": return [
      { x: 0, y: 0.32 }, { x: 0.62, y: 0.32 }, { x: 0.62, y: 0 },
      { x: 1, y: 0.5 }, { x: 0.62, y: 1 }, { x: 0.62, y: 0.68 }, { x: 0, y: 0.68 }
    ];
    case "chevron": return [
      { x: 0, y: 0 }, { x: 0.55, y: 0 }, { x: 1, y: 0.5 },
      { x: 0.55, y: 1 }, { x: 0, y: 1 }, { x: 0.45, y: 0.5 }
    ];
    default: return [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
  }
}

function makeShape(tool: DrawingTool, points: Point[], bounds: VectorShapeBounds, closed = true): VectorShape {
  return {
    kind: tool === "path" || tool === "line" ? "path" : tool === "freeform" ? "freeform" : "polygon",
    points: points.map((point) => normalizePoint(point, bounds)),
    fill: fillColor,
    stroke: closed ? "#000000" : strokeColor,
    strokeWidth: closed ? 0 : 2,
    closed
  };
}

function eventPoint(event: PointerEvent<HTMLDivElement>, zoom: number,
  pointFromClient?: (clientX: number, clientY: number) => Point | null): Point | null {
  if (pointFromClient) {
    const point = pointFromClient(event.clientX, event.clientY);
    return point ? { x: clamp(point.x, 0, 960), y: clamp(point.y, 0, 540) } : null;
  }
  const rect = event.currentTarget.getBoundingClientRect();
  return { x: clamp((event.clientX - rect.left) / zoom, 0, 960), y: clamp((event.clientY - rect.top) / zoom, 0, 540) };
}

function withSquareBounds(start: Point, current: Point): VectorShapeBounds {
  const side = Math.max(8, Math.abs(current.x - start.x), Math.abs(current.y - start.y));
  const endX = start.x + Math.sign(current.x - start.x || 1) * side;
  const endY = start.y + Math.sign(current.y - start.y || 1) * side;
  return { left: Math.min(start.x, endX), top: Math.min(start.y, endY), width: side, height: side };
}

export function VectorShapeOverlay({ activeTool, zoom, onCreate, selectedShape, selectedBounds, onUpdateSelectedShape, onEditStart, onEditEnd, pointFromClient }: {
  activeTool: VectorShapeTool;
  zoom: number;
  onCreate: (shape: VectorShape, bounds: VectorShapeBounds) => void;
  selectedShape?: VectorShape;
  selectedBounds?: VectorShapeBounds;
  onUpdateSelectedShape?: (shape: VectorShape) => void;
  onEditStart?: () => void;
  onEditEnd?: () => void;
  pointFromClient?: (clientX: number, clientY: number) => Point | null;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const draftRef = useRef<Draft | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const vertexDragRef = useRef<{ pointerId: number; kind: VectorControlKind; index: number; shape: VectorShape } | null>(null);

  useEffect(() => {
    draftRef.current = null;
    setDraft(null);
  }, [activeTool]);

  const setCurrentDraft = (next: Draft | null) => { draftRef.current = next; setDraft(next); };

  const finishPath = (closed: boolean) => {
    const current = draftRef.current;
    if (!current || current.tool !== "path" || current.points.length < (closed ? 3 : 2)) return;
    const bounds = getBounds(current.points);
    onCreate(makeShape("path", current.points, bounds, closed), bounds);
    setCurrentDraft(null);
  };

  const finishGesture = (event: PointerEvent<HTMLDivElement>) => {
    const current = draftRef.current;
    if (!current || current.tool === "path") return;
    const end = eventPoint(event, zoom, pointFromClient);
    if (!end) { setCurrentDraft(null); return; }
    const points = current.tool === "freeform" ? [...current.points, end] : [current.start, end];
    if (points.length < 2 || (current.tool === "freeform" && points.length < 3)) { setCurrentDraft(null); return; }
    const bounds = current.tool === "diamond" ? withSquareBounds(current.start, end) : getBounds(points);
    if (current.tool === "line") {
      onCreate(makeShape("line", points, bounds, false), bounds);
      setCurrentDraft(null);
      return;
    }
    const shapePoints = current.tool === "freeform"
      ? points
      : presetPoints(current.tool).map((point) => ({ x: bounds.left + point.x * bounds.width, y: bounds.top + point.y * bounds.height }));
    onCreate(makeShape(current.tool, shapePoints, bounds, current.tool !== "freeform" || points.length >= 3), bounds);
    setCurrentDraft(null);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (activeTool === "select" || activeTool === "edit") return;
    event.preventDefault();
    const point = eventPoint(event, zoom, pointFromClient);
    if (!point) return;
    if (activeTool === "path") {
      const current = draftRef.current;
      if (!current) {
        setCurrentDraft({ tool: "path", points: [point], current: point, start: point, activeIndex: 0, dragOrigin: point });
        event.currentTarget.setPointerCapture(event.pointerId);
        return;
      }
      if (current.points.length >= 3 && distance(point, current.points[0]) <= 14) { finishPath(true); return; }
      if (current.points.length >= 2 && distance(point, current.points[current.points.length - 1]) <= 5) { finishPath(false); return; }
      const index = current.points.length;
      setCurrentDraft({ ...current, points: [...current.points, point], current: point, activeIndex: index, dragOrigin: point });
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }
    setCurrentDraft({ tool: activeTool, points: [point], current: point, start: point, activeIndex: null, dragOrigin: null });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = draftRef.current;
    if (!current) return;
    const point = eventPoint(event, zoom, pointFromClient);
    if (!point) return;
    if (current.tool === "path") {
      if (current.activeIndex !== null && current.dragOrigin) {
        const dx = point.x - current.dragOrigin.x;
        const dy = point.y - current.dragOrigin.y;
        const points = [...current.points];
        if (Math.hypot(dx, dy) > 3) {
          const anchor = points[current.activeIndex];
          points[current.activeIndex] = { ...anchor, inHandle: { x: anchor.x - dx, y: anchor.y - dy }, outHandle: { x: anchor.x + dx, y: anchor.y + dy } };
        }
        setCurrentDraft({ ...current, points, current: point });
      } else setCurrentDraft({ ...current, current: point });
      return;
    }
    if (current.tool === "freeform") {
      const last = current.points[current.points.length - 1];
      setCurrentDraft({ ...current, points: distance(point, last) >= 2 ? [...current.points, point] : current.points, current: point });
      return;
    }
    setCurrentDraft({ ...current, current: point });
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const current = draftRef.current;
    if (!current) return;
    if (current.tool === "path") { setCurrentDraft({ ...current, activeIndex: null, dragOrigin: null }); return; }
    finishGesture(event);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") { event.preventDefault(); setCurrentDraft(null); }
    if (event.key === "Enter" && draftRef.current?.tool === "path") {
      event.preventDefault();
      finishPath(draftRef.current.points.length >= 3);
    }
  };

  const draftPreview = (() => {
    if (!draft) return null;
    if (draft.tool === "path") {
      const points = [...draft.points, draft.current];
      const bounds = getBounds(points);
      const shape = makeShape("path", points, bounds, false);
      return <svg viewBox="0 0 960 540" className="roforge-vector-draft" aria-hidden="true">
        <path d={buildVectorPath(shape)} fill="none" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {draft.points.map((point, index) => <circle key={index} cx={point.x} cy={point.y} r="4" fill={fillColor} stroke={strokeColor} strokeWidth="1.5" />)}
      </svg>;
    }
    if (draft.tool === "freeform") {
      const points = [...draft.points, draft.current];
      return <svg viewBox="0 0 960 540" className="roforge-vector-draft" aria-hidden="true">
        <polyline points={points.map((point) => point.x + "," + point.y).join(" ")} fill="none" stroke={strokeColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>;
    }
    const bounds = draft.tool === "diamond" ? withSquareBounds(draft.start, draft.current) : getBounds([draft.start, draft.current]);
    const points = presetPoints(draft.tool).map((point) => ({ x: bounds.left + point.x * bounds.width, y: bounds.top + point.y * bounds.height }));
    const shape = makeShape(draft.tool, points, bounds, true);
    return <svg viewBox="0 0 960 540" className="roforge-vector-draft" aria-hidden="true">
      <path d={buildVectorPath(shape)} fill={fillColor} fillOpacity=".28" stroke={strokeColor} strokeWidth="2" strokeLinejoin="round" />
    </svg>;
  })();

  if (activeTool === "select") return null;
  if (activeTool === "edit") {
    if (!selectedShape || !selectedBounds) return <div className="roforge-vector-overlay is-editing" aria-label="Selecione uma forma vetorial para editar os vértices" />;
    const shape = selectedShape;
    const bounds = selectedBounds;
    const toCanvas = (point: { x: number; y: number }) => ({ x: bounds.left + point.x * bounds.width, y: bounds.top + point.y * bounds.height });
    const pointOnShape = (clientX: number, clientY: number) => {
      const root = rootRef.current?.getBoundingClientRect();
      if (!root && !pointFromClient) return null;
      const point = pointFromClient?.(clientX, clientY) ?? (pointFromClient ? null : {
        x: (clientX - root!.left) / (root!.width / 960),
        y: (clientY - root!.top) / (root!.height / 540)
      });
      return point ? { x: clamp((point.x - bounds.left) / bounds.width, 0, 1),
        y: clamp((point.y - bounds.top) / bounds.height, 0, 1) } : null;
    };
    const startHandle = (event: PointerEvent<HTMLButtonElement>, kind: VectorControlKind, index: number) => {
      event.preventDefault();
      event.stopPropagation();
      onEditStart?.();
      vertexDragRef.current = { pointerId: event.pointerId, kind, index, shape };
      event.currentTarget.setPointerCapture(event.pointerId);
    };
    const moveHandle = (event: PointerEvent<HTMLButtonElement>) => {
      const drag = vertexDragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      event.stopPropagation();
      const point = pointOnShape(event.clientX, event.clientY);
      if (!point) return;
      onUpdateSelectedShape?.(moveVectorControl(drag.shape, drag.index, drag.kind, point));
    };
    const finishHandle = (event: PointerEvent<HTMLButtonElement>) => {
      if (vertexDragRef.current?.pointerId !== event.pointerId) return;
      event.stopPropagation();
      vertexDragRef.current = null;
      onEditEnd?.();
    };
    const nudgeHandle = (event: KeyboardEvent<HTMLButtonElement>, kind: VectorControlKind, index: number) => {
      const delta = (event.shiftKey ? 10 : 1) / Math.max(1, bounds.width);
      const dy = (event.shiftKey ? 10 : 1) / Math.max(1, bounds.height);
      const current = kind === "vertex" ? shape.points[index] : shape.points[index][kind];
      if (!current || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
      event.preventDefault(); event.stopPropagation();
      onEditStart?.();
      onUpdateSelectedShape?.(moveVectorControl(shape, index, kind, {
        x: current.x + (event.key === "ArrowRight" ? delta : event.key === "ArrowLeft" ? -delta : 0),
        y: current.y + (event.key === "ArrowDown" ? dy : event.key === "ArrowUp" ? -dy : 0)
      }));
      onEditEnd?.();
    };
    const edgeCount = shape.closed === false ? shape.points.length - 1 : shape.points.length;
    return <div ref={rootRef} className="roforge-vector-overlay is-editing" aria-label="Editar vértices e arestas">
      <svg viewBox="0 0 960 540" className="roforge-vector-edit-guides" aria-hidden="true">
        {shape.points.map((point, index) => {
          const vertex = toCanvas(point);
          return <g key={index}>
            {point.inHandle ? <line x1={vertex.x} y1={vertex.y} x2={toCanvas(point.inHandle).x} y2={toCanvas(point.inHandle).y} /> : null}
            {point.outHandle ? <line x1={vertex.x} y1={vertex.y} x2={toCanvas(point.outHandle).x} y2={toCanvas(point.outHandle).y} /> : null}
          </g>;
        })}
      </svg>
      {shape.points.map((point, index) => {
        const vertex = toCanvas(point);
        return <button key={"v" + index} type="button" className="roforge-vector-vertex" style={{ left: vertex.x, top: vertex.y }}
          title="Arraste para mover; clique com o botão direito para remover" aria-label={"Vértice " + (index + 1)}
          onPointerDown={(event) => startHandle(event, "vertex", index)} onPointerMove={moveHandle}
          onPointerUp={finishHandle} onPointerCancel={finishHandle}
          onKeyDown={(event) => nudgeHandle(event, "vertex", index)}
          onContextMenu={(event) => {
            event.preventDefault();
            const minimum = shape.closed === false ? 2 : 3;
            if (shape.points.length <= minimum) return;
            onEditStart?.();
            onUpdateSelectedShape?.({ ...shape, points: shape.points.filter((_, pointIndex) => pointIndex !== index) });
            onEditEnd?.();
          }} />;
      })}
      {shape.points.map((point, index) => (["inHandle", "outHandle"] as const).filter((key) => Boolean(point[key])).map((key) => {
        const handle = toCanvas(point[key]!);
        return <button key={key + index} type="button" className="roforge-vector-control-handle"
          style={{ left: handle.x, top: handle.y }} title={key === "inHandle" ? "Alça de curva de entrada" : "Alça de curva de saída"}
          aria-label={"Editar alça " + key + " do vértice " + (index + 1)}
          onPointerDown={(event) => startHandle(event, key, index)} onPointerMove={moveHandle}
          onPointerUp={finishHandle} onPointerCancel={finishHandle}
          onKeyDown={(event) => nudgeHandle(event, key, index)} />;
      }))}
      {Array.from({ length: edgeCount }, (_, index) => {
        const nextIndex = (index + 1) % shape.points.length;
        const first = toCanvas(shape.points[index]), second = toCanvas(shape.points[nextIndex]);
        const midpoint = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
        return <button key={"e" + index} type="button" className="roforge-vector-edge-add"
          style={{ left: midpoint.x, top: midpoint.y }} title="Adicionar vértice nesta aresta" aria-label={"Adicionar vértice na aresta " + (index + 1)}
          onClick={(event) => {
            event.stopPropagation();
            const inserted = { x: (shape.points[index].x + shape.points[nextIndex].x) / 2, y: (shape.points[index].y + shape.points[nextIndex].y) / 2 };
            const points = [...shape.points]; points.splice(index + 1, 0, inserted);
            onEditStart?.(); onUpdateSelectedShape?.({ ...shape, points }); onEditEnd?.();
          }}><Plus size={10} /></button>;
      })}
    </div>;
  }

  return <div ref={rootRef} className="roforge-vector-overlay" tabIndex={0}
    aria-label={activeTool === "path" ? "Clique para adicionar vértices; clique no primeiro ponto para fechar; arraste um ponto para criar curva; Enter finaliza" : "Desenhar forma no canvas"}
    onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp}
    onPointerCancel={() => setCurrentDraft(null)}
    onDoubleClick={() => { if (draftRef.current?.tool === "path") finishPath(false); }}
    onKeyDown={handleKeyDown}>{draftPreview}</div>;
}
