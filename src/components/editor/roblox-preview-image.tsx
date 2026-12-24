"use client";

import { useId, useState, type CSSProperties } from "react";
import type { RobloxPropertyValue } from "@/lib/ui/roblox-values";
import { imageTintMatrix, previewSliceEdges, previewSpritePlacement } from "@/lib/ui/roblox-image-preview";

type Vector = { type: "Vector2"; x: number; y: number };
type Size = { type: "UDim2"; x: { scale: number; offset: number }; y: { scale: number; offset: number } };
type Rect = { type: "Rect"; min: { x: number; y: number }; max: { x: number; y: number } };

export function RobloxPreviewImage({ source, width, height, scaleType, rectOffset, rectSize, sliceCenter, sliceScale = 1,
  tileSize, resampleMode, tint, transparency }: {
  source: string;
  width: number;
  height: number;
  scaleType: string;
  rectOffset?: RobloxPropertyValue;
  rectSize?: RobloxPropertyValue;
  sliceCenter?: RobloxPropertyValue;
  sliceScale?: number;
  tileSize?: RobloxPropertyValue;
  resampleMode?: string;
  tint?: RobloxPropertyValue;
  transparency?: number;
}) {
  const id = "roforge-image-tint-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [natural, setNatural] = useState({ width: 0, height: 0 });
  const [failed, setFailed] = useState(false);
  const size = { width: Math.max(0, width), height: Math.max(0, height) };
  const offset = rectOffset && typeof rectOffset === "object" && rectOffset.type === "Vector2" ? rectOffset as Vector : undefined;
  const region = rectSize && typeof rectSize === "object" && rectSize.type === "Vector2" ? rectSize as Vector : undefined;
  const center = sliceCenter && typeof sliceCenter === "object" && sliceCenter.type === "Rect" ? sliceCenter as Rect : undefined;
  const tile = tileSize && typeof tileSize === "object" && tileSize.type === "UDim2" ? tileSize as Size : undefined;
  const color = tint && typeof tint === "object" && tint.type === "Color3"
    ? tint : { r: 1, g: 1, b: 1 };
  const filter = "url(#" + id + ")";
  const opacity = 1 - Math.max(0, Math.min(1, transparency ?? 0));
  const sprite = {
    x: offset?.x ?? 0, y: offset?.y ?? 0,
    width: region?.x ?? 0, height: region?.y ?? 0
  };
  const hasSlice = scaleType === "Slice" && center && natural.width > 0 && natural.height > 0 &&
    center.max.x > center.min.x && center.max.y > center.min.y;
  const placement = previewSpritePlacement(natural, size, sprite, scaleType === "Slice" ? "Stretch" : scaleType);
  const spriteStyles: CSSProperties = natural.width && natural.height
    ? { position: "absolute", left: placement.left, top: placement.top,
        width: placement.width, height: placement.height, maxWidth: "none",
        imageRendering: resampleMode === "Pixelated" ? "pixelated" : "auto" }
    : { width: "100%", height: "100%", objectFit: scaleType === "Crop" ? "cover" :
      scaleType === "Fit" ? "contain" : "fill" };
  const tileWidth = Math.max(1, tile ? tile.x.scale * size.width + tile.x.offset : natural.width || 64);
  const tileHeight = Math.max(1, tile ? tile.y.scale * size.height + tile.y.offset : natural.height || 64);
  const slice = hasSlice ? previewSliceEdges(natural, center, Math.max(0, sliceScale)) : undefined;

  if (failed) return <span className="roforge-inspector-description" role="img" aria-label="Imagem indisponível">Imagem indisponível</span>;
  return <div aria-hidden="true" style={{
    position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "hidden",
    pointerEvents: "none", opacity, filter
  }}>
    <svg width="0" height="0" style={{ position: "absolute", pointerEvents: "none" }}>
      <defs><filter id={id} colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values={imageTintMatrix(color)} />
      </filter></defs>
    </svg>
    {scaleType === "Tile" ? <div style={{
      position: "absolute", inset: 0, backgroundImage: "url(" + JSON.stringify(source) + ")",
      backgroundRepeat: "repeat", backgroundSize: tileWidth + "px " + tileHeight + "px",
      imageRendering: resampleMode === "Pixelated" ? "pixelated" : "auto"
    }} /> : null}
    {hasSlice && slice ? <div style={{
      position: "absolute", inset: 0, borderStyle: "solid", borderColor: "transparent",
      borderWidth: [slice.top, slice.right, slice.bottom, slice.left].map((n) => n + "px").join(" "),
      borderImageSource: "url(" + JSON.stringify(source) + ")",
      borderImageSlice: [center.min.y, natural.width - center.max.x, natural.height - center.max.y, center.min.x].join(" ") + " fill",
      borderImageWidth: "1", borderImageRepeat: "stretch",
      imageRendering: resampleMode === "Pixelated" ? "pixelated" : "auto"
    }} /> : null}
    {/* The native image provides exact intrinsic size and sprite sampling for the Roblox preview. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={source} alt="" draggable={false} onLoad={(event) => {
      const image = event.currentTarget;
      setNatural((current) => current.width === image.naturalWidth && current.height === image.naturalHeight ? current :
        { width: image.naturalWidth, height: image.naturalHeight });
      setFailed(false);
    }} onError={() => setFailed(true)}
    style={scaleType === "Tile" || hasSlice ? { position: "absolute", width: 0, height: 0, opacity: 0 } : spriteStyles} />
  </div>;
}
