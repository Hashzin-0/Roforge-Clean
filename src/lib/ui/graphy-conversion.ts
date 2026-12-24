import { getComponentProperties } from "@/lib/registry/components";
import { createNodeForClass } from "./editor-document";
import type { UiNode } from "./schema";

/** The vector fill cannot represent a translucent Frame or an existing graphic appearance. */
export function canConvertFrameToVector(node: UiNode): boolean {
  return node.className === "Frame" && !node.editorData?.vectorShape && !node.editorData?.graphicAppearance &&
    (node.properties.BackgroundTransparency === undefined || node.properties.BackgroundTransparency === 0) &&
    (node.properties.Style === undefined || (typeof node.properties.Style === "object" &&
      node.properties.Style.type === "EnumItem" && node.properties.Style.value === "Custom"));
}

/** Convert an opaque rectangular Frame to an editable vector while preserving its hierarchy. */
export function frameToVector(node: UiNode): UiNode {
  if (!canConvertFrameToVector(node)) return node;
  const image = createNodeForClass("ImageLabel", node.id);
  const allowed = new Set(getComponentProperties("ImageLabel").map(property => property.name));
  const common = Object.fromEntries(Object.entries(node.properties).filter(([name]) => allowed.has(name)));
  const color = node.properties.BackgroundColor3;
  const hex = color && typeof color === "object" && color.type === "Color3"
    ? "#" + [color.r,color.g,color.b].map(channel => Math.round(channel*255).toString(16).padStart(2,"0")).join("")
    : "#ffffff";
  return { ...image, name:node.name, children:node.children,
    properties:{...image.properties,...common,BackgroundTransparency:1,Image:""},
    editorData:{...node.editorData,vectorShape:{kind:"polygon",closed:true,
      points:[{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}],
      fill:hex,stroke:hex,strokeWidth:0}}
  };
}
