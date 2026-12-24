import type { UiNode } from "./schema";
function enumValue(node: UiNode | undefined, property: string, fallback: string): string {
  const value = node?.properties[property];
  return value && typeof value === "object" && value.type === "EnumItem" ? value.value : fallback;
}
function number(node: UiNode | undefined, property: string, fallback: number) {
  const value = node?.properties[property];return typeof value === "number" ? value : fallback;
}
export type FlexPlacement = {
  flexGrow: number;
  flexShrink: number;
  flexBasis: "auto" | "0%";
  alignSelf: "auto" | "flex-start" | "flex-end" | "center" | "stretch";
};
export type FlexDistribution = {
  justifyContent: "flex-start" | "center" | "flex-end" | "space-around" | "space-between" | "space-evenly";
  alignItems: "flex-start" | "center" | "flex-end" | "stretch";
};
const align = (value:string): FlexPlacement["alignSelf"] => value === "Start"?"flex-start":
  value==="End"?"flex-end":value==="Stretch"?"stretch":value==="Center"?"center":"auto";
const distribute = (value:string): FlexDistribution["justifyContent"] => value==="SpaceAround"?"space-around":
  value==="SpaceBetween"?"space-between":value==="SpaceEvenly"?"space-evenly":"flex-start";
export function previewFlexItem(child: UiNode, layout: UiNode): FlexPlacement {
  const modifier = child.children.find((node) => node.className === "UIFlexItem");
  const mode = enumValue(modifier,"FlexMode","None");
  const horizontal=enumValue(layout,"FillDirection","Vertical")==="Horizontal";
  const flexMode=enumValue(layout,horizontal?"HorizontalFlex":"VerticalFlex","None");
  const grow = Math.max(0,number(modifier,"GrowRatio",1));
  const shrink = Math.max(0,number(modifier,"ShrinkRatio",1));
  return {
    flexGrow:mode==="Custom" ? grow : ["Grow","Fill"].includes(mode) || flexMode==="Fill" ? 1 : 0,
    flexShrink:mode==="Custom" ? shrink : ["Shrink","Fill"].includes(mode) ? 1 : 0,
    flexBasis: mode==="Fill" ? "0%" : "auto",
    alignSelf: align(enumValue(modifier,"ItemLineAlignment",enumValue(layout,"ItemLineAlignment","Automatic")))
  };
}
export function previewFlexDistribution(layout:UiNode, horizontal:boolean, baseMain:string, baseCross:string):FlexDistribution{
  const main = enumValue(layout,horizontal?"HorizontalFlex":"VerticalFlex","None");
  const cross = enumValue(layout,horizontal?"VerticalFlex":"HorizontalFlex","None");
  const mainJustify=distribute(main);
  return {
    justifyContent: mainJustify==="flex-start" ? (baseMain==="flex-end"?"flex-end":baseMain==="center"?"center":"flex-start") : mainJustify,
    alignItems: cross==="Fill"?"stretch":baseCross==="flex-start"?"flex-start":baseCross==="flex-end"?"flex-end":baseCross==="stretch"?"stretch":"center"
  };
}
