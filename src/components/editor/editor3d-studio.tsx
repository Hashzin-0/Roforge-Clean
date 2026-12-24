"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import type { UiSpatial3D, UiSpatialPart, UiGameplayCamera, UiNode } from "@/lib/ui/schema";
import { DEFAULT_SPATIAL3D, DEFAULT_GAMEPLAY_CAMERA, SURFACE_FACES, faceTransform, surfaceDimensions, createSpatialPart, clampSpatialSize } from "@/lib/ui/editor3d";
import { clientPointOnSurface, type SurfacePoint, type SurfaceQuad } from "@/lib/ui/surface-projection";

export type SpatialView = "spatial" | "surface" | "split" | "camera" | "simulate";

export function Editor3DStudio({
  config, onChange, placement, onPlacementChange, hudDistance, onHudDistanceChange, parts, onPartsChange, selectedPartId, onSelectPart, camera, onCameraChange, selectedNodeId, onSelectNode, onUpdatePartNode, onRemovePartNode
}: {
  config: UiSpatial3D | undefined;
  onChange: (value: UiSpatial3D) => void;
  placement: "hud"|"world";
  onPlacementChange: (value:"hud"|"world")=>void;
  hudDistance:number;
  onHudDistanceChange:(distance:number)=>void;
  parts: UiSpatialPart[];
  onPartsChange: (parts: UiSpatialPart[]) => void;
  selectedPartId: string;
  onSelectPart: (id: string) => void;
  camera: UiGameplayCamera;
  onCameraChange: (config: UiGameplayCamera) => void;
  selectedNodeId: string;
  onSelectNode: (id: string) => void;
  onUpdatePartNode: (partId: string, node: UiNode) => void;
  onRemovePartNode: (partId: string, nodeId: string) => void;
}) {
  const spatial = config ?? DEFAULT_SPATIAL3D;
  const selectedChild = parts.find(p => p.id === selectedPartId);
  const dims = surfaceDimensions(selectedChild ? { ...selectedChild, partName:selectedChild.name } : spatial);
  const current = selectedChild ?? spatial;
  const selectedPartNode = selectedChild?.nodes.find(node => node.id === selectedNodeId);
  const changeCurrent = (next: UiSpatial3D | UiSpatialPart) => {
    if (selectedChild) onPartsChange(parts.map(p => p.id === selectedChild.id ? next as UiSpatialPart : p));
    else onChange(next as UiSpatial3D);
  };
  const vector = (key: "position" | "rotation" | "size", label: string, step: number) => (
    <fieldset className="roforge-3d-fieldset">
      <legend>{label}</legend>
      <div className="roforge-3d-vector">
        {(["x", "y", "z"] as const).map((axis) => (
          <label key={axis}>{axis.toUpperCase()}
            <input type="number" value={current[key][axis]} step={step} min={key === "size" ? 0.05 : key === "position" ? -512 : -360}
              max={key === "size" ? 512 : key === "position" ? 512 : 360}
              onChange={(event) => {
                const value = Number(event.target.value);
                if (!Number.isFinite(value)) return;
                const faceAxes = current.face === "Left" || current.face === "Right" ? ["y","z"] :
                  current.face === "Top" || current.face === "Bottom" ? ["x","z"] : ["x","y"];
                const maximum = key === "size" && faceAxes.includes(axis) ? 4096/current.pixelsPerStud :
                  key === "size" ? 512 : key === "position" ? 512 : 360;
                const bounded = Math.min(maximum,Math.max(key === "size" ? 0.05 : key === "position" ? -512 : -360, value));
                changeCurrent({ ...current, [key]: { ...current[key], [axis]: bounded } });
              }} />
          </label>
        ))}
      </div>
    </fieldset>
  );
  return <div className="roforge-3d-editor">
    <div className="roforge-panel-heading">Configuração espacial <span>SurfaceGui</span></div>
    <p className="roforge-inspector-description">Part + SurfaceGui para HUD 3D ou painel no mundo. A orientação frontal é inicial; os elementos podem girar independentemente durante as animações.</p>
    <fieldset className="roforge-3d-fieldset">
      <legend>Destino da interface</legend>
      <div role="group" aria-label="Destino 3D">
        <button type="button" className={placement==="hud"?"roforge-3d-active-part":""} onClick={()=>onPlacementChange("hud")}>HUD 3D</button>
        <button type="button" className={placement==="world"?"roforge-3d-active-part":""} onClick={()=>onPlacementChange("world")}>Painel no mundo</button>
      </div>
      {placement==="hud"?<label>Distância HUD (studs)
        <input type="number" min={2} max={60} step={0.5} value={hudDistance}
          onChange={event=>{const value=Number(event.target.value);if(Number.isFinite(value))onHudDistanceChange(Math.max(2,Math.min(60,value)));}}/>
      </label>:null}
      <p className="roforge-inspector-description">HUD: SurfaceGui no PlayerGui com Adornee na Part local. Mundo: Part fixa no Workspace. ViewportFrame é opcional para visualização de modelos 3D.</p>
    </fieldset>
    {!config ? <button type="button" className="roforge-image-import" onClick={() => onChange({ ...DEFAULT_SPATIAL3D,position:placement==="hud"?{x:0,y:0,z:0}:DEFAULT_SPATIAL3D.position })}>Criar PanelPart + SurfaceGui</button> : null}

    <div className="roforge-3d-part-panel">
      <div className="roforge-panel-heading">Composição de Parts <span>{parts.length + 1}</span></div>
      <button type="button" className="roforge-image-import" onClick={() => {
        const index = Math.max(0,...parts.map(p => Number(p.id.slice(5)) || 0)) + 1;
        const part = createSpatialPart(index);
        onPartsChange([...parts, part]); onSelectPart(part.id);
      }} disabled={parts.length >= 32}>+ Nova Part (relevo)</button>
      <button type="button" className={selectedPartId === "main" ? "roforge-3d-active-part" : ""} onClick={() => onSelectPart("main")}>Principal · {spatial.partName}</button>
      {parts.map(part => <div key={part.id} className="roforge-3d-part-row">
        <button type="button" className={selectedPartId === part.id ? "roforge-3d-active-part" : ""} onClick={() => onSelectPart(part.id)}>{part.name}</button>
        <button type="button" title={"Excluir " + part.name} aria-label={"Excluir " + part.name} onClick={() => { onPartsChange(parts.filter(p => p.id !== part.id)); onSelectPart("main"); }}>×</button>
      </div>)}
    </div>
    <label>Nome da Part
      <input value={current === spatial ? spatial.partName : selectedChild?.name ?? ""} maxLength={80} onChange={(event) => selectedChild ? changeCurrent({ ...selectedChild, name: event.target.value }) : onChange({ ...spatial, partName: event.target.value })} />
    </label>
    <label>Face da SurfaceGui
      <select value={current.face} onChange={(event) => changeCurrent({ ...current, face: event.target.value as UiSpatial3D["face"] })}>
        {SURFACE_FACES.map((face) => <option key={face} value={face}>{face}</option>)}
      </select>
    </label>
    {vector("position", "Position (studs)", 0.25)}
    {vector("rotation", "Orientation (graus)", 5)}
    <label>Orientação inicial
      <select value={current.orientation??"front"} onChange={event=>{
        const next=event.target.value as "front"|"perspective";
        changeCurrent({...current,orientation:next,
          rotation:{...current.rotation,y:next==="front"?0:12}});
      }}>
        <option value="front">Frontal</option><option value="perspective">Perspectiva</option>
      </select>
    </label>
    {vector("size", "Size (studs)", 0.25)}
    <label>PixelsPerStud
      <input type="number" min={8} max={256} step={1} value={current.pixelsPerStud}
        onChange={(event) => {
          const value = Number(event.target.value);
          if (Number.isFinite(value)) changeCurrent({ ...current, pixelsPerStud: Math.min(256, Math.max(8, Math.round(value))) });
        }} />
    </label>
    <p className="roforge-inspector-description">Canvas: {dims.width} × {dims.height} pixels (face {spatial.face}).</p>
    <label>Transparência da Part
      <input type="range" min={0} max={1} step={0.05} value={current.transparency}
        onChange={(event) => changeCurrent({ ...current, transparency: Number(event.target.value) })} />
      <span>{current.transparency.toFixed(2)}</span>
    </label>
    <label>LightInfluence
      <input type="range" min={0} max={1} step={0.05} value={current.lightInfluence}
        onChange={(event) => changeCurrent({ ...current, lightInfluence: Number(event.target.value) })} />
    </label>
    <label className="roforge-3d-checkbox"><input type="checkbox" checked={selectedChild ? false : current.anchored} disabled={Boolean(selectedChild)} onChange={(event) => changeCurrent({ ...current, anchored: event.target.checked })} /> Anchored {selectedChild ? "(WeldConstraint mantém a Part conectada)" : ""}</label>
    <label className="roforge-3d-checkbox"><input type="checkbox" checked={current.canCollide} onChange={(event) => changeCurrent({ ...current, canCollide: event.target.checked })} /> CanCollide</label>
    <label className="roforge-3d-checkbox"><input type="checkbox" checked={current.alwaysOnTop} onChange={(event) => changeCurrent({ ...current, alwaysOnTop: event.target.checked })} /> AlwaysOnTop</label>
    {selectedChild ? <>
      <label>Cor da Part<input type="color" value={selectedChild.color} onChange={event => changeCurrent({ ...selectedChild, color: event.target.value })}/></label>
      <label>Texto de superfície<input maxLength={120} value={selectedChild.label} onChange={event => changeCurrent({ ...selectedChild, label: event.target.value,
        nodes: selectedChild.nodes.map(node => node.name === "BannerText" ?
          { ...node, properties: { ...node.properties, Text:event.target.value } } : node) })}/></label>
      <p className="roforge-inspector-description">Posição relativa à Part principal. Sua SurfaceGui possui uma hierarquia visual própria.</p>
      <div className="roforge-panel-heading">Elementos da {selectedChild.name}</div>
      <p className="roforge-inspector-description">O catálogo insere componentes na superfície principal. Selecione, arraste e redimensione diretamente na cena.</p>
      {selectedChild.nodes.map(node => <div className="roforge-3d-part-row" key={node.id}>
        <button type="button" className={selectedNodeId === node.id ? "roforge-3d-active-part" : ""}
          onClick={() => onSelectNode(node.id)}>{node.name} · {node.className}</button>
        <button type="button" onClick={() => onRemovePartNode(selectedChild.id,node.id)} aria-label={"Excluir "+node.name}>×</button>
      </div>)}
      {selectedPartNode ? <fieldset className="roforge-3d-fieldset">
        <legend>Inspector · {selectedPartNode.className}</legend>
        <label>Nome<input value={selectedPartNode.name} maxLength={100}
          onChange={event => onUpdatePartNode(selectedChild.id,{...selectedPartNode,name:event.target.value})}/></label>
        {["Text","Image"].filter(property => property in selectedPartNode.properties).map(property =>
          <label key={property}>{property}<input value={String(selectedPartNode.properties[property] ?? "")}
            onChange={event=>onUpdatePartNode(selectedChild.id,{...selectedPartNode,
              properties:{...selectedPartNode.properties,[property]:event.target.value}})}/></label>)}
        {(["Position","Size"] as const).map(property => {
          const value = selectedPartNode.properties[property];
          if (!value || typeof value !== "object" || value.type !== "UDim2") return null;
          return <div key={property} className="roforge-3d-vector">
            {(["x","y"] as const).map(axis => <label key={axis}>{property} {axis.toUpperCase()} offset
              <input type="number" value={value[axis].offset} onChange={event => {
                const next = Number(event.target.value);
                if (!Number.isFinite(next)) return;
                onUpdatePartNode(selectedChild.id,{...selectedPartNode, properties:{
                  ...selectedPartNode.properties,[property]:{...value,[axis]:{...value[axis],offset:Math.max(-4096,Math.min(4096,next))}}
                }});
              }}/></label>)}
          </div>;
        })}
      </fieldset> : null}
    </> : <button type="button" className="roforge-image-import" onClick={() => onChange({ ...DEFAULT_SPATIAL3D })}>Restaurar Part principal</button>}
    <div className="roforge-3d-camera-settings">
      <div className="roforge-panel-heading">Câmera do jogador</div>
      <label className="roforge-3d-checkbox"><input type="checkbox" checked={camera.enabled}
        onChange={event => onCameraChange({ ...camera, enabled: event.target.checked })}/> Ativar câmera Scriptable ao abrir o painel</label>
      <label>FieldOfView<input type="number" min={20} max={100} value={camera.fieldOfView}
        onChange={event => onCameraChange({ ...camera, fieldOfView: Math.max(20, Math.min(100, Number(event.target.value) || 70)) })}/></label>
      <label>Tempo de transição (s)<input type="number" min={0} max={5} step={0.05} value={camera.transition}
        onChange={event => onCameraChange({ ...camera, transition: Math.max(0, Math.min(5, Number(event.target.value) || 0)) })}/></label>
      {(["x","y","z"] as const).map(axis => <label key={axis}>Camera offset {axis.toUpperCase()}
        <input type="number" step={0.25} value={camera.offset[axis]} onChange={event => onCameraChange({
          ...camera, offset: { ...camera.offset, [axis]: Math.max(-512,Math.min(512,Number(event.target.value) || 0)) } })}/></label>)}
      {(["x","y","z"] as const).map(axis => <label key={axis}>Camera rotation {axis.toUpperCase()}
        <input type="number" step={1} value={camera.rotation[axis]} onChange={event => onCameraChange({
          ...camera, rotation: { ...camera.rotation, [axis]: Math.max(-360,Math.min(360,Number(event.target.value) || 0)) } })}/></label>)}
      {(["parallax","tilt","idleSway","clickImpulse","dynamicFov"] as const).map(effect => <fieldset key={effect} className="roforge-3d-fieldset">
        <legend>{effect}</legend>
        <label className="roforge-3d-checkbox"><input type="checkbox" checked={camera[effect].enabled}
          onChange={event => onCameraChange({ ...camera, [effect]: { ...camera[effect], enabled: event.target.checked } })}/> Ativado</label>
        {(["intensity","smoothing","speed"] as const).map(field => <label key={field}>{field}
          <input type="number" min={field === "smoothing" ? 0.01 : 0} max={field === "smoothing" ? 2 : 10} step={0.05}
            value={camera[effect][field]} onChange={event => onCameraChange({
              ...camera, [effect]: { ...camera[effect], [field]: Math.max(field === "smoothing" ? 0.01 : 0,
                Math.min(field === "smoothing" ? 2 : 10, Number(event.target.value) || 0)) } })}/></label>)}
      </fieldset>)}
      <button type="button" className="roforge-image-import" onClick={() => onCameraChange({ ...DEFAULT_GAMEPLAY_CAMERA, enabled: camera.enabled })}>Restaurar efeitos</button>
    </div>
    <p className="roforge-inspector-description">No modo estático, o pacote inclui a ScreenGui original no StarterGui, a Part com SurfaceGui no Workspace e um plugin de sincronização opcional para o Studio. No modo script, tudo é construído em Luau.</p>
  </div>;
}

export function Editor3DViewport({
  config, children, onMove, onSurfacePointerMove, onSurfacePointerEnd, onSurfaceDrop, parts = [], selectedPartId = "main", onSelectPart, onChangePart, onPartChangeStart, onPartChangeEnd, renderSecondary, camera = DEFAULT_GAMEPLAY_CAMERA, mode = "spatial"
}: {
  config: UiSpatial3D;
  children: (pointFromClient: (clientX: number, clientY: number) => SurfacePoint | null) => ReactNode;
  onMove: (position: UiSpatial3D["position"]) => void;
  onSurfacePointerMove?: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onSurfacePointerEnd?: () => void;
  onSurfaceDrop?: (className: string, point: SurfacePoint) => void;
  parts?: UiSpatialPart[];
  selectedPartId?: string;
  onSelectPart?: (id: string) => void;
  onChangePart?: (id: string, next: UiSpatialPart | UiSpatial3D) => void;
  onPartChangeStart?: () => void;
  onPartChangeEnd?: () => void;
  renderSecondary?: (part: UiSpatialPart, projectPoint: (clientX: number, clientY: number) => SurfacePoint | null) => ReactNode;
  camera?: UiGameplayCamera;
  mode?: SpatialView;
}) {
  const [transformAxis, setTransformAxis] = useState<"x"|"y"|"z">("y");
  const [transformMode, setTransformMode] = useState<"rotation"|"size">("rotation");
  const transformDrag = useRef<{ pointerId:number; x:number; y:number; partId:string; part:UiSpatial3D|UiSpatialPart; axis:"x"|"y"|"z"; mode:"rotation"|"size" } | null>(null);
  const currentPart = parts.find(part => part.id === selectedPartId) ?? config;
  const updateTransform = (value:number, part:UiSpatial3D|UiSpatialPart, partId:string, axis:"x"|"y"|"z", kind:"rotation"|"size") => {
    const bounded = kind === "size" ? clampSpatialSize(value) : Math.max(-360, Math.min(360, value));
    onChangePart?.(partId, { ...part, [kind]: { ...part[kind], [axis]: bounded } });
  };
  const cornerRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const extraCornerRefs = useRef<Record<string, (HTMLSpanElement | null)[]>>({});
  const [orbit, setOrbit] = useState({ x: -14, y: -22 });
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [animationTime, setAnimationTime] = useState(0);
  const [clickImpulse, setClickImpulse] = useState(0);
  useEffect(() => {
    if (mode !== "simulate" || !camera.idleSway.enabled) return;
    let frame = 0;
    const tick = (time: number) => { setAnimationTime(time / 1000); frame=requestAnimationFrame(tick); };
    frame=requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  },[mode,camera.idleSway.enabled]);
  useEffect(() => {
    if (mode !== "simulate" || clickImpulse < 0.005) return;
    const frame=requestAnimationFrame(() => setClickImpulse(current => current * Math.exp(-0.22 * Math.max(0.01,camera.clickImpulse.speed))));
    return () => cancelAnimationFrame(frame);
  },[mode,clickImpulse,camera.clickImpulse.speed]);
  const [partGesture, setPartGesture] = useState<{ id: number; axis: "x" | "y" | "z"; startX: number; startY: number; original: UiSpatial3D["size"]; partId: string } | null>(null);
  const [partMoveGesture,setPartMoveGesture] = useState<{
    id:number;kind:"xy"|"z";partId:string;startX:number;startY:number;
    startPosition:UiSpatial3D["position"];
  }|null>(null);
  const [zoom, setZoom] = useState(0.72);
  const [focus, setFocus] = useState(() => ({ ...config.position }));
  const gesture = useRef<{ id: number; x: number; y: number; start: { x: number; y: number; z: number }; kind: "orbit" | "move" | "moveZ" } | null>(null);
  const dims = surfaceDimensions(config);
  const units = 55;
  const width = dims.studsWidth * units;
  const height = dims.studsHeight * units;
  const depth = config.size.z * units;
  // The shared Editor2D document is authored in a 960x540 local coordinate system.
  // Map those coordinates onto the physical face; do not base editing on a projected bounding box.
  const panelSize = { width: 960, height: 540 };
  const pointOnSecondary = (partId: string, clientX: number, clientY: number): SurfacePoint | null => {
    const corners = extraCornerRefs.current[partId]?.map(el => el?.getBoundingClientRect());
    if (!corners || corners.length !== 4 || corners.some(rect => !rect)) return null;
    return clientPointOnSurface(corners.map(rect => ({ x: rect!.left, y: rect!.top })) as unknown as SurfaceQuad,
      { x: clientX, y: clientY }, { width: 960, height: 540 });
  };
  const pointFromClient = (clientX: number, clientY: number): SurfacePoint | null => {
    const corners = cornerRefs.current.map((element) => element?.getBoundingClientRect());
    if (corners.length !== 4 || corners.some((rect) => !rect)) return null;
    const quad = corners.map((rect) => ({ x: rect!.left, y: rect!.top })) as unknown as SurfaceQuad;
    return clientPointOnSurface(quad, { x: clientX, y: clientY }, panelSize);
  };
  const onDown = (event: ReactPointerEvent<HTMLDivElement>, kind: "orbit" | "move" | "moveZ") => {
    if (event.button !== 0 && event.pointerType !== "touch") return;
    gesture.current = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      start: kind === "orbit" ? { ...orbit, z: 0 } : { ...config.position },
      kind
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
    event.stopPropagation();
    if (kind !== "orbit") onPartChangeStart?.();
  };
  const onMovePointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (current.kind === "orbit") {
      setOrbit({ x: Math.min(80, Math.max(-80, current.start.x - dy * 0.35)), y: current.start.y + dx * 0.35 });
    } else if (current.kind === "moveZ") {
      onMove({ ...config.position,
        z: Math.round(Math.min(512, Math.max(-512, current.start.z + dy / (units * zoom))) * 4) / 4 });
    } else {
      onMove({
        ...config.position,
        x: Math.round(Math.min(512, Math.max(-512, current.start.x + dx / (units * zoom))) * 4) / 4,
        y: Math.round(Math.min(512, Math.max(-512, current.start.y - dy / (units * zoom))) * 4) / 4
      });
    }
  };
  const done = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (gesture.current?.id === event.pointerId) {
      if (gesture.current.kind !== "orbit") onPartChangeEnd?.();
      gesture.current=null;
    }
  };
  const gameplay = mode === "camera" || mode === "simulate";
  const swayX = mode === "simulate" && camera.idleSway.enabled ?
    Math.sin(animationTime * camera.idleSway.speed) * camera.idleSway.intensity * 8 : 0;
  const swayY = mode === "simulate" && camera.idleSway.enabled ?
    Math.cos(animationTime * camera.idleSway.speed * 0.75) * camera.idleSway.intensity * 8 : 0;
  const dynamicFov = mode === "simulate" && camera.dynamicFov.enabled ?
    (Math.abs(cursor.x)+Math.abs(cursor.y))*camera.dynamicFov.intensity : 0;
  const cameraZoom = Math.max(0.15,Math.min(3,
    (16/Math.max(2,Math.abs(camera.offset.z))) * (70/(camera.fieldOfView+dynamicFov)) + clickImpulse*.05));
  const partTransform = "translate3d(" + (config.position.x - focus.x) * units + "px, " + -(config.position.y - focus.y) * units +
    "px, " + -(config.position.z - focus.z) * units + "px) rotateZ(" + config.rotation.z +
    "deg) rotateY(" + config.rotation.y + "deg) rotateX(" + config.rotation.x + "deg)";
  const surfaceTransform = faceTransform(config, units);
  const baseWidth = config.size.x * units;
  const baseHeight = config.size.y * units;
  const faces = [
    { id: "front", width: baseWidth, height: baseHeight, transform: "translateZ(" + depth / 2 + "px)" },
    { id: "back", width: baseWidth, height: baseHeight, transform: "rotateY(180deg) translateZ(" + depth / 2 + "px)" },
    { id: "right", width: depth, height: baseHeight, transform: "rotateY(90deg) translateZ(" + baseWidth / 2 + "px)" },
    { id: "left", width: depth, height: baseHeight, transform: "rotateY(-90deg) translateZ(" + baseWidth / 2 + "px)" },
    { id: "top", width: baseWidth, height: depth, transform: "rotateX(90deg) translateZ(" + baseHeight / 2 + "px)" },
    { id: "bottom", width: baseWidth, height: depth, transform: "rotateX(-90deg) translateZ(" + baseHeight / 2 + "px)" }
  ];
  return <div className="roforge-3d-scene" role="application" aria-label="Viewport espacial Editor3D: arraste o fundo para orbitar e use o gizmo para mover a Part"
    onPointerDownCapture={(event) => {
      if (mode === "simulate" && camera.clickImpulse.enabled && event.button === 0)
        setClickImpulse(current => Math.min(1,current+camera.clickImpulse.intensity));
    }}
    onPointerDown={(event) => { if (event.target === event.currentTarget && !gameplay) onDown(event, "orbit"); }}
    onPointerMove={(event) => {
      const bounds = event.currentTarget.getBoundingClientRect();
      if (bounds.width && bounds.height) setCursor({
        x: Math.max(-1, Math.min(1, (event.clientX - bounds.left - bounds.width / 2) / (bounds.width / 2))),
        y: Math.max(-1, Math.min(1, (event.clientY - bounds.top - bounds.height / 2) / (bounds.height / 2)))
      });
      if (partMoveGesture && partMoveGesture.id === event.pointerId) {
        const part=parts.find(p => p.id === partMoveGesture.partId);
        if (!part) return;
        const xDelta=(event.clientX-partMoveGesture.startX)/(units*zoom);
        const yDelta=(partMoveGesture.startY-event.clientY)/(units*zoom);
        const nextPosition=partMoveGesture.kind==="xy" ?
          { ...partMoveGesture.startPosition,
            x:Math.max(-512,Math.min(512,Math.round((partMoveGesture.startPosition.x+xDelta)*4)/4)),
            y:Math.max(-512,Math.min(512,Math.round((partMoveGesture.startPosition.y+yDelta)*4)/4)) } :
          { ...partMoveGesture.startPosition,
            z:Math.max(-512,Math.min(512,Math.round((partMoveGesture.startPosition.z-yDelta)*4)/4)) };
        onChangePart?.(part.id,{...part,position:nextPosition});
        return;
      }
      if (partGesture && partGesture.id === event.pointerId) {
        const selected = parts.find(p => p.id === partGesture.partId);
        const size = { ...partGesture.original };
        const delta = (partGesture.axis === "y" ? partGesture.startY - event.clientY : event.clientX - partGesture.startX) / (units * zoom);
        const active = selected ?? config;
        const canvasAxes = active.face === "Left" || active.face === "Right" ? ["y","z"] :
          active.face === "Top" || active.face === "Bottom" ? ["x","z"] : ["x","y"];
        const maximum = canvasAxes.includes(partGesture.axis) ? 4096 / active.pixelsPerStud : 512;
        size[partGesture.axis] = Math.min(maximum, clampSpatialSize(partGesture.original[partGesture.axis] + delta));
        if (selected) onChangePart?.(partGesture.partId, { ...selected, size });
        else onChangePart?.("main", { ...config, size });
        return;
      }
      onMovePointer(event); onSurfacePointerMove?.(event);
    }}
    onPointerUp={(event) => { if(partGesture || partMoveGesture) onPartChangeEnd?.(); setPartGesture(null); setPartMoveGesture(null); done(event); onSurfacePointerEnd?.(); }}
    onPointerCancel={(event) => { if(partGesture || partMoveGesture) onPartChangeEnd?.(); setPartGesture(null); setPartMoveGesture(null); done(event); onSurfacePointerEnd?.(); }}
    onDragOver={(event) => { if (onSurfaceDrop) event.preventDefault(); }}
    onDrop={(event) => {
      event.preventDefault();
      const className = event.dataTransfer.getData("application/x-roforge-class");
      if (!className || className === "ScreenGui") return;
      const point = selectedPartId !== "main" ?
        pointOnSecondary(selectedPartId,event.clientX,event.clientY) : pointFromClient(event.clientX,event.clientY);
      if (point) onSurfaceDrop?.(className,point);
    }}
    onWheel={(event) => { setZoom((value) => Math.min(1.5, Math.max(0.25, value - Math.sign(event.deltaY) * 0.06))); }}>
    <div className="roforge-3d-background" onPointerDown={(event) => { if (!gameplay) onDown(event, "orbit"); }} />
    <div className="roforge-3d-axis" aria-hidden="true"><span>X</span><span>Y</span><span>Z</span></div>
    <div className="roforge-3d-scene-controls">
      <button type="button" onClick={() => { setOrbit({ x: -14, y: -22 }); setZoom(0.72); setFocus({ ...config.position }); }}>Centralizar câmera</button>
      <span>Zoom: {Math.round(zoom * 100)}%</span>
    </div>
    {(mode === "spatial" || mode === "split") && <div className="studio-part-transform" aria-label="Transformar Part selecionada"
      onPointerDown={event => event.stopPropagation()}>
      <strong>{selectedPartId === "main" ? config.partName : (currentPart as UiSpatialPart).name}</strong>
      <div className="studio-transform-options">
        {(["rotation","size"] as const).map(kind => <button key={kind} type="button" aria-pressed={transformMode === kind}
          onClick={() => setTransformMode(kind)}>{kind === "rotation" ? "Girar" : "Tamanho"}</button>)}
        {(["x","y","z"] as const).map(axis => <button key={axis} type="button" aria-pressed={transformAxis === axis}
          onClick={() => setTransformAxis(axis)}>{axis.toUpperCase()}</button>)}
      </div>
      <button type="button" className="studio-transform-drag" title="Arraste para transformar ou use as setas"
        onPointerDown={event => {
          if (event.button !== 0 && event.pointerType !== "touch") return;
          event.preventDefault(); event.stopPropagation(); onPartChangeStart?.();
          transformDrag.current = {pointerId:event.pointerId,x:event.clientX,y:event.clientY,partId:selectedPartId,
            part:currentPart,axis:transformAxis,mode:transformMode};
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          const drag = transformDrag.current;
          if (!drag || drag.pointerId !== event.pointerId) return;
          const delta = event.clientX - drag.x + drag.y - event.clientY;
          updateTransform(drag.part[drag.mode][drag.axis] + delta * (drag.mode === "rotation" ? 0.6 : 1/(55*zoom)),
            drag.part, drag.partId, drag.axis, drag.mode);
        }}
        onPointerUp={event => { if (transformDrag.current?.pointerId === event.pointerId) { transformDrag.current=null; onPartChangeEnd?.(); } }}
        onPointerCancel={() => { if (transformDrag.current) { transformDrag.current=null; onPartChangeEnd?.(); } }}
        onKeyDown={event => {
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
          event.preventDefault(); updateTransform(currentPart[transformMode][transformAxis] +
            (event.key === "ArrowUp" ? 1 : -1) * (transformMode === "rotation" ? 5 : .25),
            currentPart, selectedPartId, transformAxis, transformMode);
        }}>
        Arrastar · {Math.round(currentPart[transformMode][transformAxis]*100)/100}{transformMode === "rotation" ? "°" : " studs"}
      </button>
      <label>{transformMode === "rotation" ? "Graus" : "Studs"} <input type="number" step={transformMode === "rotation" ? 1 : .25}
        value={Math.round(currentPart[transformMode][transformAxis]*100)/100}
        onChange={event => { if (event.target.value !== "" && Number.isFinite(Number(event.target.value)))
          updateTransform(Number(event.target.value), currentPart, selectedPartId, transformAxis, transformMode); }}/></label>
    </div>}

    <div className="roforge-3d-camera" style={{ transition: gameplay ? "transform " +
      Math.max(0.02,Math.min(1,camera.parallax.smoothing)) + "s ease-out" : undefined,
      transform: gameplay ?
        "translate3d(" + (-camera.offset.x*units - cursor.x*(mode==="simulate" && camera.parallax.enabled ?
          camera.parallax.intensity*units : 0) + swayX) + "px," +
          (camera.offset.y*units + cursor.y*(mode==="simulate" && camera.parallax.enabled ?
            camera.parallax.intensity*units : 0) + swayY) + "px,0) " +
          "rotateX(" + (-camera.rotation.x + (mode==="simulate" && camera.tilt.enabled ? -cursor.y*camera.tilt.intensity*5 : 0)) + "deg) " +
          "rotateY(" + (-camera.rotation.y + (mode==="simulate" && camera.tilt.enabled ? cursor.x*camera.tilt.intensity*5 : 0)) + "deg) " +
          "rotateZ(" + (-camera.rotation.z) + "deg) scale(" + cameraZoom + ")" :
        "rotateX(" + orbit.x + "deg) rotateY(" + orbit.y + "deg) scale(" + zoom + ")"
    }}>
      <div className="roforge-3d-object" style={{ transform: partTransform }}>
        {parts.map(part => {
          const sx = part.size.x * units, sy = part.size.y * units, sz = part.size.z * units;
          const selected = part.id === selectedPartId;
          return <div key={part.id} className={"roforge-3d-secondary-part" + (selected ? " is-selected" : "")}
            style={{ transform: "translate3d(" + part.position.x * units + "px," + -part.position.y * units + "px," +
              -part.position.z * units + "px) rotateZ(" + part.rotation.z + "deg) rotateY(" + part.rotation.y +
              "deg) rotateX(" + part.rotation.x + "deg)" }}>
            {[
              {id:"front",width:sx,height:sy,transform:"translateZ("+sz/2+"px)"},
              {id:"back",width:sx,height:sy,transform:"rotateY(180deg) translateZ("+sz/2+"px)"},
              {id:"left",width:sz,height:sy,transform:"rotateY(-90deg) translateZ("+sx/2+"px)"},
              {id:"right",width:sz,height:sy,transform:"rotateY(90deg) translateZ("+sx/2+"px)"},
              {id:"top",width:sx,height:sz,transform:"rotateX(-90deg) translateZ("+sy/2+"px)"},
              {id:"bottom",width:sx,height:sz,transform:"rotateX(90deg) translateZ("+sy/2+"px)"}
            ].map(side => <div key={side.id} className="roforge-3d-part" style={{
              width:side.width,height:side.height,marginLeft:-side.width/2,marginTop:-side.height/2,
              transform:side.transform,background:part.color,opacity:1-part.transparency
            }}/>)}
            {(() => {
              const side = part.face === "Left" || part.face === "Right";
              const top = part.face === "Top" || part.face === "Bottom";
              const faceWidth=(side?sz:sx),faceHeight=(top?sz:sy);
              return <div className="roforge-3d-secondary-face" data-card-mode={mode} style={{
                width:faceWidth,height:faceHeight,marginLeft:-faceWidth/2,marginTop:-faceHeight/2,
                transform:faceTransform({ ...config, size:part.size, face:part.face },units),
                background:part.color,opacity:1-part.transparency
              }} onPointerDown={event => {
                if(mode!=="simulate"){ event.stopPropagation();onSelectPart?.(part.id); }
              }}>
                <span key={mode} className="studio-card-beam" aria-hidden="true"/>
                {renderSecondary ? <div className="roforge-3d-secondary-canvas" style={{
                  width:960,height:540,transform:"scale("+faceWidth/960+","+faceHeight/540+")"
                }}>
                  {[{x:0,y:0},{x:960,y:0},{x:960,y:540},{x:0,y:540}].map((corner,index) =>
                    <span key={index} aria-hidden="true" className="roforge-3d-corner-probe"
                      style={{left:corner.x,top:corner.y}}
                      ref={element => {
                        if (!extraCornerRefs.current[part.id]) extraCornerRefs.current[part.id]=[null,null,null,null];
                        extraCornerRefs.current[part.id][index]=element;
                      }}/>)}
                  {renderSecondary(part,(clientX,clientY)=>pointOnSecondary(part.id,clientX,clientY))}
                </div> : <span>{part.label}</span>}
              </div>;
            })()}
            {selected && (mode==="spatial" || mode==="split") ? <>
              <div role="button" tabIndex={0} aria-label={"Mover Part " + part.name + " nos eixos X e Y"}
                className="roforge-3d-move-gizmo roforge-3d-child-move"
                onPointerDown={event => {
                  event.preventDefault();event.stopPropagation();onSelectPart?.(part.id);onPartChangeStart?.();
                  setPartMoveGesture({id:event.pointerId,kind:"xy",partId:part.id,startX:event.clientX,
                    startY:event.clientY,startPosition:part.position});
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onKeyDown={event => {
                  const delta=event.shiftKey?1:0.25;let position=part.position;
                  if(event.key==="ArrowRight")position={...position,x:position.x+delta};
                  else if(event.key==="ArrowLeft")position={...position,x:position.x-delta};
                  else if(event.key==="ArrowUp")position={...position,y:position.y+delta};
                  else if(event.key==="ArrowDown")position={...position,y:position.y-delta};
                  else return;
                  event.preventDefault();onChangePart?.(part.id,{...part,position});
                }}>✥</div>
              <div role="button" tabIndex={0} aria-label={"Mover Part " + part.name + " no eixo Z"}
                className="roforge-3d-move-z roforge-3d-child-move-z"
                onPointerDown={event => {
                  event.preventDefault();event.stopPropagation();onSelectPart?.(part.id);onPartChangeStart?.();
                  setPartMoveGesture({id:event.pointerId,kind:"z",partId:part.id,startX:event.clientX,
                    startY:event.clientY,startPosition:part.position});
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onKeyDown={event => {
                  if(event.key!=="PageUp"&&event.key!=="PageDown")return;
                  event.preventDefault();onChangePart?.(part.id,{...part,position:{...part.position,
                    z:Math.max(-512,Math.min(512,part.position.z+(event.key==="PageUp"?0.25:-0.25)))}});
                }}>Z</div>
            </> : null}
            {selected && mode === "spatial" ? (["x","y","z"] as const).map(axis =>
              <div key={axis} role="button" tabIndex={0} className={"roforge-3d-size-gizmo roforge-size-" + axis}
                aria-label={"Redimensionar " + part.name + " no eixo " + axis}
                style={{ transform: "translate3d(" + (axis === "x" ? sx/2 : 0) + "px," +
                  (axis === "y" ? -sy/2 : 0) + "px," + (-sz/2) + "px)" }}
                onPointerDown={event => { event.preventDefault(); event.stopPropagation(); onSelectPart?.(part.id); onPartChangeStart?.(); setPartGesture({
                  id: event.pointerId, axis, startX: event.clientX, startY: event.clientY, original: part.size, partId: part.id
                }); event.currentTarget.setPointerCapture(event.pointerId); }}
                onPointerUp={() => { setPartGesture(null); onPartChangeEnd?.(); }} onPointerCancel={() => { setPartGesture(null); onPartChangeEnd?.(); }}
                onKeyDown={event => {
                  if (!["ArrowUp","ArrowDown"].includes(event.key)) return;
                  event.preventDefault(); const amount = event.key === "ArrowUp" ? 0.25 : -0.25;
                  onChangePart?.(part.id, { ...part, size: { ...part.size, [axis]: clampSpatialSize(part.size[axis] + amount) } });
                }}>{axis.toUpperCase()}</div>) : null}
          </div>;
        })}
        {faces.map((face) => <div key={face.id} className="roforge-3d-part" style={{ width: face.width, height: face.height,
          marginLeft: -face.width / 2, marginTop: -face.height / 2,
          opacity: 1 - config.transparency, transform: face.transform }} />)}
        <div className="roforge-3d-surface-plane" data-card-mode={mode} style={{ width, height, marginLeft: -width / 2, marginTop: -height / 2, transform: surfaceTransform }}>
          <span key={mode} className="studio-card-beam" aria-hidden="true"/>
          <div className="roforge-3d-surface-content" style={{ width: panelSize.width, height: panelSize.height, transform: "scale(" + width / panelSize.width + ", " + height / panelSize.height + ")" }}>
            {[
              { left: 0, top: 0 }, { left: panelSize.width, top: 0 },
              { left: panelSize.width, top: panelSize.height }, { left: 0, top: panelSize.height }
            ].map((corner, index) => <span key={index} aria-hidden="true" className="roforge-3d-corner-probe"
              ref={(element) => { cornerRefs.current[index] = element; }}
              style={{ left: corner.left, top: corner.top }} />)}
            {children(pointFromClient)}
          </div>
        </div>
        {selectedPartId === "main" && (mode === "spatial" || mode === "split") ? (["x","y","z"] as const).map(axis =>
          <div key={axis} role="button" tabIndex={0} className={"roforge-3d-size-gizmo roforge-size-main-" + axis}
            aria-label={"Redimensionar PanelPart no eixo " + axis}
            style={{ transform: "translate3d(" + (axis === "x" ? baseWidth/2 : 0) + "px," +
              (axis === "y" ? -baseHeight/2 : 0) + "px," + (-depth/2) + "px)" }}
            onPointerDown={event => { event.preventDefault(); event.stopPropagation(); onPartChangeStart?.(); setPartGesture({
              id: event.pointerId, axis, startX: event.clientX, startY: event.clientY, original: config.size, partId: "main"
            }); event.currentTarget.setPointerCapture(event.pointerId); }}
            onPointerUp={() => { setPartGesture(null); onPartChangeEnd?.(); }} onPointerCancel={() => { setPartGesture(null); onPartChangeEnd?.(); }}
            onKeyDown={event => {
              if (!["ArrowUp","ArrowDown"].includes(event.key)) return;
              event.preventDefault(); const amount = event.key === "ArrowUp" ? 0.25 : -0.25;
              onChangePart?.("main", { ...config, size: { ...config.size, [axis]: clampSpatialSize(config.size[axis] + amount) } });
            }}>{axis.toUpperCase()}</div>) : null}
        <div className="roforge-3d-move-gizmo" role="button" tabIndex={0} aria-label="Mover Part nos eixos X e Y" hidden={mode !== "spatial" && mode !== "split"}
          onPointerDown={(event) => onDown(event, "move")} onPointerMove={onMovePointer} onPointerUp={done} onPointerCancel={done}
          onKeyDown={(event) => {
            const delta = event.shiftKey ? 1 : 0.25;
            if (event.key === "ArrowRight") onMove({ ...config.position, x: config.position.x + delta });
            if (event.key === "ArrowLeft") onMove({ ...config.position, x: config.position.x - delta });
            if (event.key === "ArrowUp") onMove({ ...config.position, y: config.position.y + delta });
            if (event.key === "ArrowDown") onMove({ ...config.position, y: config.position.y - delta });
          }}>✥</div>
        <div className="roforge-3d-move-z" role="button" tabIndex={0} aria-label="Mover Part no eixo Z" hidden={mode !== "spatial" && mode !== "split"}
          onPointerDown={(event) => onDown(event, "moveZ")}
          onKeyDown={(event) => {
            if (event.key === "PageUp" || event.key === "PageDown") {
              event.preventDefault();
              const delta = event.shiftKey ? 1 : 0.25;
              onMove({ ...config.position, z: Math.min(512, Math.max(-512, config.position.z + (event.key === "PageUp" ? delta : -delta))) });
            }
          }}>Z</div>
      </div>
    </div>
  </div>;
}
