import { z } from "zod";
import {
  UiDocumentSchema, UiSpatial3DSchema,
  type UiDocument, type UiNode, type UiMotionAction
} from "./schema";
import { DEFAULT_SPATIAL3D, surfaceDimensions, spatialWorldPosition } from "./editor3d";
import { getComponentProperties } from "@/lib/registry/components";

const viewportSchema=z.object({
  width:z.number().int().min(320).max(4096),
  height:z.number().int().min(240).max(4096)
}).strict();

export const DimensionalConversionSchema=z.object({
  document:UiDocumentSchema,
  target:z.enum(["2d","3d"]),
  mode:z.enum(["normal","advanced","hybrid"]).optional(),
  placement:z.enum(["hud","world"]).optional(),
  hudDistance:z.number().finite().min(2).max(60).optional(),
  nodeIds:z.array(z.string().min(1).max(100)).min(1).max(32).optional(),
  orientation:z.enum(["front","perspective"]).default("front"),
  depthStep:z.number().finite().min(0.05).max(2).default(0.22),
  viewport:viewportSchema.default({width:1920,height:1080}),
  spatial3d:UiSpatial3DSchema.optional(),
  flattenParts:z.boolean().default(false)
}).strict();

const mappingSchema=z.record(
  z.string().min(1).max(100),
  z.string().min(1).max(100)
).refine(map=>Object.keys(map).length<=250,{message:"Máximo de 250 mapeamentos."});

export const StyleTransferSchema=z.object({
  source:UiDocumentSchema,
  destination:UiDocumentSchema,
  mapping:mappingSchema.default({}),
  nodeIds:z.array(z.string().min(1).max(100)).min(1).max(32).optional(),
  strict:z.boolean().default(false),
  includeDecorators:z.boolean().default(true)
}).strict();

export const MotionTransferSchema=z.object({
  source:UiDocumentSchema,
  destination:UiDocumentSchema,
  mapping:mappingSchema.default({}),
  nodeIds:z.array(z.string().min(1).max(100)).min(1).max(32).optional(),
  strict:z.boolean().default(false),
  mode:z.enum(["replace-mapped","append"]).default("replace-mapped")
}).strict();

export class UiConversionError extends Error {
  constructor(message:string,public readonly code="CONVERSION_FAILED"){super(message);}
}

type Result={data:UiDocument;meta:{engine:string;preserved:string[];warnings:string[];[key:string]:unknown}};
type TypedDimension={type:"UDim2";x:{scale:number;offset:number};y:{scale:number;offset:number}};
function isDimension(v:unknown):v is TypedDimension{
  if(!v||typeof v!=="object")return false;
  const p=v as Record<string,unknown>;
  return p.type==="UDim2"&&p.x!==null&&p.y!==null&&typeof p.x==="object"&&typeof p.y==="object";
}
function scaleUd2(value:TypedDimension,sx:number,sy:number):TypedDimension{
  return {type:"UDim2",
    x:{scale:value.x.scale,offset:Math.round(value.x.offset*sx*1000)/1000},
    y:{scale:value.y.scale,offset:Math.round(value.y.offset*sy*1000)/1000}};
}
function scaleResponsive(doc:UiDocument,sx:number,sy:number){
  if(!doc.responsive)return;
  doc.responsive=doc.responsive.map(rule=>({
    ...rule,minWidth:Math.max(0,Math.min(8192,Math.round(rule.minWidth*sx))),
    maxWidth:Math.max(1,Math.min(8192,Math.round(rule.maxWidth*sx))),
    properties:{...rule.properties,
      ...(rule.properties.Position?{Position:scaleUd2(rule.properties.Position,sx,sy)}:{}),
      ...(rule.properties.Size?{Size:scaleUd2(rule.properties.Size,sx,sy)}:{})
    }
  }));
}
function scaleNode(node:UiNode,sx:number,sy:number):UiNode{
  const result:UiNode={...node,properties:{...node.properties},children:node.children.map(child=>scaleNode(child,sx,sy))};
  // Roblox scale is parent-relative; only absolute offsets change in pixel density conversion.
  for(const key of ["Position","Size","CanvasSize","CellSize","CellPadding"]){
    const value=node.properties[key];
    if(isDimension(value)){
      result.properties[key]=scaleUd2(value,sx,sy);
    }
  }
  return result;
}


// Screen-space bounds are computed once, before the selected element is moved
// into an independent SurfaceGui. Rotation/constraint-driven positions are
// explicitly approximate; the exact original UDim2 values are stored for reversal.
type Rect={x:number;y:number;width:number;height:number};
function dims(value:unknown,parent:number,fallback:number):number{
  if(value && typeof value==="object" && "scale" in value && "offset" in value){
    const v=value as {scale:number;offset:number};
    return v.scale*parent+v.offset;
  }
  return fallback;
}
function nodeBounds(node:UiNode,parent:Rect):Rect{
  const size=node.properties.Size;
  const pos=node.properties.Position;
  const point=node.properties.AnchorPoint;
  const x=isDimension(size)?dims(size.x,parent.width,200):200;
  const y=isDimension(size)?dims(size.y,parent.height,100):100;
  const width=Math.max(12,Math.abs(x)),height=Math.max(12,Math.abs(y));
  let anchorX=0,anchorY=0;
  if(point && typeof point==="object" && point.type==="Vector2"){
    anchorX=point.x;anchorY=point.y;
  }
  return {x:parent.x+(isDimension(pos)?dims(pos.x,parent.width,0):0)-anchorX*width,
    y:parent.y+(isDimension(pos)?dims(pos.y,parent.height,0):0)-anchorY*height,
    width,height};
}
type Located={node:UiNode;parent:UiNode;index:number;rect:Rect};
function locateNode(root:UiNode,id:string,screen:Rect):Located|undefined{
  function scan(parent:UiNode,area:Rect):Located|undefined{
    for(const [index,node] of parent.children.entries()){
      const rect=nodeBounds(node,area);
      if(node.id===id)return {node,parent,index,rect};
      const nested=scan(node,rect);
      if(nested)return nested;
    }
    return undefined;
  }
  return scan(root,screen);
}
const whole={type:"UDim2" as const,x:{scale:1,offset:0},y:{scale:1,offset:0}};
const origin={type:"UDim2" as const,x:{scale:0,offset:0},y:{scale:0,offset:0}};
function restoreParts(doc:UiDocument,ids:Set<string>|null,flatten:boolean,warnings:string[]):void{
  const remaining:NonNullable<UiDocument["spatialParts"]>=[];
  for(const part of [...(doc.spatialParts??[])].reverse()){
    const source=part.sourceLayout;
    const shouldRestore=ids===null || part.nodes.some(node=>ids.has(node.id));
    if(!shouldRestore){remaining.unshift(part);continue;}
    if(!source && !flatten)throw new UiConversionError(
      "A Part "+part.id+" não tem histórico reversível. Autorize flattenParts para achatá-la.",
      "SPATIAL_PARTS_REQUIRE_FLATTEN");
    if(source){
      const node=part.nodes[0];
      if(!node)continue;
      const parent=source.parentId===doc.root.id?doc.root:
        locateNode(doc.root,source.parentId,{x:0,y:0,width:4096,height:4096})?.node;
      if(!parent)throw new UiConversionError(
        "O pai original de "+part.id+" não existe mais.","MISSING_ORIGINAL_PARENT");
      node.properties={...node.properties};
      if(source.position!==undefined)node.properties.Position=structuredClone(source.position);
      else delete node.properties.Position;
      if(source.size!==undefined)node.properties.Size=structuredClone(source.size);
      else delete node.properties.Size;
      parent.children.splice(Math.min(source.index,parent.children.length),0,node);
    }else{
      // Manually authored secondary Parts may contain several independent nodes.
      for(const node of part.nodes)doc.root.children.push(node);
      warnings.push("Part manual "+part.id+" achatada sem preservar posição, profundidade ou orientação.");
    }
  }
  if(remaining.length)doc.spatialParts=remaining;
  else delete doc.spatialParts;
}
function extractParts(doc:UiDocument,selected:string[],canvas:Rect,primary:NonNullable<UiDocument["spatial3d"]>|undefined,
  depthStep:number,orientation:"front"|"perspective",warnings:string[]):void{
  const parts=doc.spatialParts??[];
  const reserved=new Set(parts.map(p=>p.id));
  for(const nodeId of selected){
    const located=locateNode(doc.root,nodeId,canvas);
    if(!located)throw new UiConversionError("Elemento não encontrado ou já convertido: "+nodeId,"NODE_NOT_FOUND");
    if(parts.length>=32)throw new UiConversionError("Máximo de 32 Parts por interface.","PART_LIMIT");
    const {node,parent,index,rect}=located;
    if(!getComponentProperties(node.className).some(p=>p.name==="Position"))
      throw new UiConversionError("Somente GuiObjects podem ser convertidos isoladamente.","INVALID_NODE");

    const base=primary??DEFAULT_SPATIAL3D;
    const x=((rect.x+rect.width/2)/canvas.width-0.5)*base.size.x;
    const y=(0.5-(rect.y+rect.height/2)/canvas.height)*base.size.y;
    const z=(parts.length+1)*depthStep;
    const xStuds=Math.max(0.05,Math.min(512,rect.width/canvas.width*base.size.x));
    const yStuds=Math.max(0.05,Math.min(512,rect.height/canvas.height*base.size.y));
    let partId="part-"+node.id.replace(/[^A-Za-z0-9_-]/g,"-").slice(0,49);
    if(!/^[A-Za-z]/.test(partId))partId="part-"+partId;
    let suffix=1,unique=partId;
    while(reserved.has(unique)){unique=partId.slice(0,57)+"-"+suffix++;}partId=unique;
    reserved.add(partId);
    const copy=structuredClone(node);
    const oldPos=copy.properties.Position,oldSize=copy.properties.Size;
    copy.properties.Position=structuredClone(origin);
    copy.properties.Size=structuredClone(whole);
    parent.children.splice(index,1);
    const position=primary?{x,y,z}:{x:base.position.x+x,y:base.position.y+y,z:base.position.z+z};
    const size={x:xStuds,y:yStuds,z:0.18};
    const pixelsPerStud=Math.min(256,Math.max(8,Math.floor(Math.min(4096/xStuds,4096/yStuds,
      Math.max(rect.width/xStuds,rect.height/yStuds)))));
    parts.push({
      id:partId,name:("Layer "+parts.length+" "+node.name).replace(/[^A-Za-z0-9 _-]/g,"").slice(0,80)||"Layer",
      position,rotation:{x:0,y:orientation==="front"?0:12,z:0},size,face:"Front",
      pixelsPerStud,anchored:true,canCollide:false,transparency:0,
      alwaysOnTop:false,lightInfluence:0,color:"#ffffff",label:node.name.slice(0,120),
      orientation,sourceLayout:{parentId:parent.id,index,
        ...(oldPos!==undefined?{position:structuredClone(oldPos)}:{}),
        ...(oldSize!==undefined?{size:structuredClone(oldSize)}:{})},nodes:[copy]
    });
  }
  if(parts.length)doc.spatialParts=parts;
  if(selected.length)warnings.push("Posição visual calculada na resolução de referência; layouts automáticos e rotação podem exigir ajuste manual no Studio.");
}
export function convertDimensional(raw:unknown):Result{
  const {document,target,viewport,spatial3d,flattenParts,nodeIds,mode,orientation,depthStep,placement,hudDistance}=
    DimensionalConversionSchema.parse(raw);
  const output:UiDocument=structuredClone(document);
  const warnings:string[]=[];
  const previousPlacement=document.spatialTarget??(document.spatial3d?"world":"hud");
  if(target==="3d"&&placement==="hud"&&previousPlacement==="world"&&output.spatial3d){
    output.spatial3d={...output.spatial3d,position:{x:0,y:0,z:0}};
  }
  const initial=output.spatialMode??(output.spatial3d?
    (output.spatialParts?.length?"advanced":"normal"):(output.spatialParts?.length?"hybrid":"2d"));
  const selected=nodeIds??[];
  if(target==="3d"){
    output.spatialTarget=placement??output.spatialTarget??"hud";
    if(hudDistance!==undefined)output.hudDistance=hudDistance;
    else if(output.spatialTarget==="hud")output.hudDistance??=10;
  }else if(placement!==undefined||hudDistance!==undefined)
    throw new UiConversionError("placement/hudDistance apenas para 3D.","INVALID_DESTINATION_OPTIONS");
  const canvas={x:0,y:0,width:viewport.width,height:viewport.height};
  if(target==="3d"){
    const desired=mode??(selected.length?(output.spatial3d?"advanced":"hybrid"):
      (output.spatialMode??(output.spatial3d?(output.spatialParts?.length?"advanced":"normal"):"normal")));
    if(desired==="normal"){
      if(output.spatialParts?.length)restoreParts(output,null,flattenParts,warnings);
      if(!output.spatial3d){
        const initial=structuredClone(spatial3d??DEFAULT_SPATIAL3D);
        const primary=UiSpatial3DSchema.parse({...initial,orientation,
          ...(output.spatialTarget==="hud"&&!spatial3d?{position:{x:0,y:0,z:0}}:{}) ,
          rotation:orientation==="perspective"?{...initial.rotation,y:initial.rotation.y+12}:initial.rotation});
        const pixels=surfaceDimensions(primary);
        output.root=scaleNode(output.root,pixels.width/viewport.width,pixels.height/viewport.height);
        scaleResponsive(output,pixels.width/viewport.width,pixels.height/viewport.height);
        output.spatial3d=primary;
      }
      output.spatialMode="normal";
    }else if(desired==="advanced"){
      if(output.spatialMode==="hybrid"){
        restoreParts(output,null,flattenParts,warnings);
      }
      if(!output.spatial3d){
        const initial=structuredClone(spatial3d??DEFAULT_SPATIAL3D);
        const primary=UiSpatial3DSchema.parse({...initial,orientation,
          ...(output.spatialTarget==="hud"&&!spatial3d?{position:{x:0,y:0,z:0}}:{}) ,
          rotation:orientation==="perspective"?{...initial.rotation,y:initial.rotation.y+12}:initial.rotation});
        const pixels=surfaceDimensions(primary);
        output.root=scaleNode(output.root,pixels.width/viewport.width,pixels.height/viewport.height);
        scaleResponsive(output,pixels.width/viewport.width,pixels.height/viewport.height);
        output.spatial3d=primary;
      }
      const pixels=surfaceDimensions(output.spatial3d!);
      const ids=selected.length?selected:output.root.children.filter(n=>
        getComponentProperties(n.className).some(p=>p.name==="Position")).map(n=>n.id);
      if(ids.length)extractParts(output,ids,{x:0,y:0,width:pixels.width,height:pixels.height},
        output.spatial3d,depthStep,orientation,warnings);
      output.spatialMode=output.spatialParts?.length?"advanced":"normal";
    }else{
      if(output.spatial3d){
        const previousPrimary=output.spatial3d;
        const pixels=surfaceDimensions(previousPrimary);
        for(const part of output.spatialParts??[]){
          part.position=spatialWorldPosition(previousPrimary,part);
          part.rotation={x:previousPrimary.rotation.x+part.rotation.x,
            y:previousPrimary.rotation.y+part.rotation.y,
            z:previousPrimary.rotation.z+part.rotation.z};
          // The original source layout now belongs to a ScreenGui, not the former SurfaceGui.
          if(part.sourceLayout){
            if(isDimension(part.sourceLayout.position))part.sourceLayout.position=
              scaleUd2(part.sourceLayout.position,viewport.width/pixels.width,viewport.height/pixels.height);
            if(isDimension(part.sourceLayout.size))part.sourceLayout.size=
              scaleUd2(part.sourceLayout.size,viewport.width/pixels.width,viewport.height/pixels.height);
          }
        }
        if((output.spatialParts?.length??0)>0 &&
          Object.values(previousPrimary.rotation).some(angle=>angle!==0))
          warnings.push("Orientações compostas usam ângulos Euler; confira painéis com rotações não triviais no Studio.");
        output.root=scaleNode(output.root,viewport.width/pixels.width,viewport.height/pixels.height);
        scaleResponsive(output,viewport.width/pixels.width,viewport.height/pixels.height);
        delete output.spatial3d;
      }
      const ids=selected.length?selected:output.root.children.filter(n=>
        getComponentProperties(n.className).some(p=>p.name==="Position")).map(n=>n.id);
      if(!ids.length&&!output.spatialParts?.length)throw new UiConversionError(
        "Nenhum componente visual disponível para modo híbrido.","EMPTY_SELECTION");
      if(ids.length)extractParts(output,ids,canvas,undefined,depthStep,orientation,warnings);
      output.spatialMode="hybrid";
    }
  }else{
    if(spatial3d||mode)throw new UiConversionError("spatial3d/mode não se aplicam ao destino 2D.","INVALID_DESTINATION_OPTIONS");
    if(selected.length){
      const requested=new Set(selected);
      const extracted:UiNode[]=[];
      const originalSurface=output.spatial3d?surfaceDimensions(output.spatial3d):null;
      // A child of the main SurfaceGui can become 2D while the remaining
      // children stay on a physical BasePart. This enables normal→hybrid.
      for(const id of selected){
        const isPart=output.spatialParts?.some(p=>p.nodes.some(n=>n.id===id));
        if(isPart)continue;
        if(!originalSurface)throw new UiConversionError("Elemento 3D não encontrado: "+id,"NODE_NOT_FOUND");
        const found=locateNode(output.root,id,{x:0,y:0,width:originalSurface.width,height:originalSurface.height});
        if(!found)throw new UiConversionError("Elemento 3D não encontrado: "+id,"NODE_NOT_FOUND");
        const copy=found.node;
        found.parent.children.splice(found.index,1);
        if(found.parent!==output.root){
          const anchor=copy.properties.AnchorPoint;
          const ax=anchor&&typeof anchor==="object"&&anchor.type==="Vector2"?anchor.x:0;
          const ay=anchor&&typeof anchor==="object"&&anchor.type==="Vector2"?anchor.y:0;
          copy.properties={...copy.properties,
            Position:{type:"UDim2",x:{scale:0,offset:found.rect.x+ax*found.rect.width},
              y:{scale:0,offset:found.rect.y+ay*found.rect.height}},
            Size:{type:"UDim2",x:{scale:0,offset:found.rect.width},y:{scale:0,offset:found.rect.height}}};
          warnings.push("O elemento "+id+" saiu de um contêiner aninhado; revise efeitos dependentes do pai.");
        }
        extracted.push(copy);
      }
      if(!originalSurface && !output.spatialParts?.length)throw new UiConversionError(
        "A conversão parcial para 2D exige elementos 3D.","MISSING_PARTS");
      // Full 3D panels need a separate 2D overlay when only some children
      // are restored: preserve remaining content in a dedicated World Part.
      if(output.spatial3d){
        const primary=output.spatial3d;
        const pixels=surfaceDimensions(primary);
        const sx=viewport.width/pixels.width,sy=viewport.height/pixels.height;
        for(const part of output.spatialParts??[]){
          part.position=spatialWorldPosition(primary,part);
          part.rotation={x:primary.rotation.x+part.rotation.x,
            y:primary.rotation.y+part.rotation.y,z:primary.rotation.z+part.rotation.z};
        }
        if(output.root.children.length){
          if((output.spatialParts?.length??0)>=32)throw new UiConversionError("Limite de Parts.","PART_LIMIT");
          output.spatialParts??=[];
          output.spatialParts.push({id:"RoforgeBase",name:"Roforge Base",
            position:primary.position,rotation:primary.rotation,size:primary.size,face:primary.face,
            pixelsPerStud:primary.pixelsPerStud,anchored:primary.anchored,canCollide:primary.canCollide,
            transparency:primary.transparency,alwaysOnTop:primary.alwaysOnTop,
            lightInfluence:primary.lightInfluence,color:"#ffffff",label:"Painel 3D preservado",
            nodes:output.root.children});
          output.root.children=[];
        }
        delete output.spatial3d;
        restoreParts(output,requested,flattenParts,warnings);
        output.root.children.push(...extracted);
        output.root=scaleNode(output.root,sx,sy);
        scaleResponsive(output,sx,sy);
        warnings.push("Componentes 3D restantes mantidos em Parts no mundo; a seleção retornou à ScreenGui.");
      }else restoreParts(output,requested,flattenParts,warnings);
      if(output.spatialParts?.length)output.spatialMode="hybrid";
      else {delete output.spatialMode;delete output.spatialTarget;delete output.hudDistance;}
    }else{
      if(!output.spatial3d&&!output.spatialParts?.length)throw new UiConversionError(
        "O documento já é inteiramente 2D.","SAME_DIMENSION");
      restoreParts(output,null,flattenParts,warnings);
      if(output.spatial3d){
        const pixels=surfaceDimensions(output.spatial3d);
        output.root=scaleNode(output.root,viewport.width/pixels.width,viewport.height/pixels.height);
        scaleResponsive(output,viewport.width/pixels.width,viewport.height/pixels.height);
        delete output.spatial3d;
      }
      delete output.spatialMode;
      delete output.spatialTarget;
      delete output.hudDistance;
      if(output.gameplayCamera){delete output.gameplayCamera;
        warnings.push("Configurações exclusivas da câmera espacial foram removidas.");}
    }
  }
  const validated=UiDocumentSchema.parse(output);
  return {data:validated,meta:{
    engine:"dimensional-conversion",source:initial,target,
    mode:output.spatialMode??"2d",nodeIds:selected,
    preserved:["node IDs","motion","interactions","tokens","component definitions","responsive rules"],
    viewport,placement:output.spatialTarget??null,warnings
  }};
}

type Entry={node:UiNode;path:string};
function indexNodes(document:UiDocument):Map<string,Entry>{
  const items=new Map<string,Entry>();
  const add=(node:UiNode,path:string)=>{
    items.set(node.id,{node,path});
    for(const [idx,child] of node.children.entries())add(child,path+"/"+child.name+"#"+idx);
  };
  add(document.root,"root");
  for(const [idx,part] of (document.spatialParts??[]).entries())
    for(const [n,node] of part.nodes.entries())add(node,"spatialpart#"+idx+"/"+node.name+"#"+n);
  return items;
}
function matchNodes(source:UiDocument,destination:UiDocument,map:Record<string,string>,strict:boolean,selected?:string[]){
  const sources=indexNodes(source),destinations=indexNodes(destination);
  const paths=new Map<string,string>();
  for(const [id,entry] of destinations)paths.set(entry.path,id);
  const matches=new Map<string,string>();
  const filter=selected?new Set(selected):undefined;
  if(filter)for(const id of filter)if(!sources.has(id))
    throw new UiConversionError("Nó de origem não encontrado: "+id,"NODE_NOT_FOUND");
  const used=new Set<string>();
  const unmatched:string[]=[];
  for(const from of Object.keys(map)){
    if(!sources.has(from)||!destinations.has(map[from]))
      throw new UiConversionError("Mapeamento inexistente: "+from+" → "+map[from],"INVALID_MAPPING");
  }
  const resolve=(id:string)=>{
    if(map[id])return map[id];
    if(destinations.has(id))return id;
    return paths.get(sources.get(id)?.path??"");
  };
  // Fail on ambiguous aliases rather than overwriting two source nodes into one destination.
  for(const [id,entry] of sources){
    if(filter&&!filter.has(id))continue;
    if(entry.node.className==="ScreenGui"||DECORATORS.has(entry.node.className))continue;
    const to=resolve(id);
    if(!to||!destinations.has(to)){unmatched.push(id);continue;}
    if(used.has(to))throw new UiConversionError("Vários nós de origem apontam para "+to,"AMBIGUOUS_MAPPING");
    used.add(to);matches.set(id,to);
  }
  if(strict&&unmatched.length)throw new UiConversionError("Nós não mapeados: "+unmatched.slice(0,10).join(", "),"UNMAPPED_NODES");
  return {sources,destinations,matches,unmatched};
}

const STYLE=new Set([
  "BackgroundColor3","BackgroundTransparency","BorderColor3","BorderSizePixel","BorderMode",
  "TextColor3","TextTransparency","TextStrokeColor3","TextStrokeTransparency","TextSize","TextScaled",
  "Font","FontFace","TextXAlignment","TextYAlignment","TextWrapped",
  "ImageColor3","ImageTransparency","ResampleMode",
  "PlaceholderColor3","ScrollBarImageColor3","ScrollBarImageTransparency",
  "ScrollBarThickness","ScrollBarInset","VerticalScrollBarPosition"
]);
const DECORATORS=new Set(["UICorner","UIStroke","UIGradient"]);
function allNodeIds(document:UiDocument){
  const ids=new Set<string>(indexNodes(document).keys());
  for(const definition of document.componentDefinitions??[])
    for(const variant of definition.variants)
      for(const id of indexSingle(variant.root).keys())ids.add(id);
  return ids;
}
function indexSingle(root:UiNode){
  const ids=new Map<string,UiNode>();
  const visit=(node:UiNode)=>{ids.set(node.id,node);node.children.forEach(visit)};
  visit(root);return ids;
}
function transferDecorator(src:UiNode,dst:UiNode,usedIds:Set<string>,serial:{value:number}):UiNode{
  const copied:UiNode={...dst,properties:{...dst.properties},children:[...dst.children]};
  // Modify only decoration subtree: never copy destination scripts or application callbacks.
  for(const [name,value] of Object.entries(src.properties))copied.properties[name]=structuredClone(value);
  for(const child of src.children.filter(node=>DECORATORS.has(node.className))){
    const match=copied.children.find(c=>c.className===child.className);
    if(match)copied.children=copied.children.map(n=>n===match?transferDecorator(child,match,usedIds,serial):n);
    else {
      let id="";
      do{id="roforge-theme-"+serial.value++}while(usedIds.has(id));
      usedIds.add(id);
      const next:UiNode={id,className:child.className,name:child.name,properties:{},children:[]};
      copied.children=[...copied.children,transferDecorator(child,next,usedIds,serial)];
    }
  }
  return copied;
}
export function transferStyle(raw:unknown):Result{
  const {source,destination,mapping,strict,includeDecorators,nodeIds}=StyleTransferSchema.parse(raw);
  const result:UiDocument=structuredClone(destination);
  const {sources,matches,unmatched}=matchNodes(source,result,mapping,strict,nodeIds);
  const targets=indexNodes(result);
  const ids=allNodeIds(result),serial={value:1};
  let changed=0;
  for(const [sourceId,destId] of matches){
    const src=sources.get(sourceId)!.node,dst=targets.get(destId)!.node;
    if(DECORATORS.has(src.className)||DECORATORS.has(dst.className))continue;
    const available=new Set(getComponentProperties(dst.className).map(p=>p.name));
    const applied:string[]=[];
    for(const [key,value] of Object.entries(src.properties)){
      if(!STYLE.has(key)||!available.has(key))continue;
      dst.properties[key]=structuredClone(value);
      applied.push(key);
    }
    if(applied.length){
      const bindings=dst.editorData?.tokenBindings;
      if(bindings){
        const next={...bindings};
        for(const name of applied)delete next[name];
        dst.editorData={...dst.editorData,tokenBindings:next};
      }
    }
    if(includeDecorators){
      for(const deco of src.children.filter(c=>DECORATORS.has(c.className))){
        const old=dst.children.find(c=>c.className===deco.className);
        if(old)dst.children=dst.children.map(c=>c===old?transferDecorator(deco,old,ids,serial):c);
        else {
          let id="";
          do{id="roforge-theme-"+serial.value++}while(ids.has(id));
          ids.add(id);
          dst.children.push(transferDecorator(deco,{id,className:deco.className,name:deco.name,properties:{},children:[]},ids,serial));
        }
      }
    }
    if(applied.length||includeDecorators&&src.children.some(c=>DECORATORS.has(c.className)))changed++;
  }
  const validated=UiDocumentSchema.parse(result);
  return {data:validated,meta:{engine:"style-transfer",changedNodes:changed,matchedNodes:matches.size,
    preserved:["Position","Size","AnchorPoint","Rotation","ZIndex","LayoutOrder","motion","interactions","responsive","assets","content"],
    warnings:unmatched.length?["Nós de origem sem correspondência: "+unmatched.slice(0,15).join(", ")]:[]}};
}

export function transferMotion(raw:unknown):Result{
  const {source,destination,mapping,strict,mode,nodeIds}=MotionTransferSchema.parse(raw);
  const result:UiDocument=structuredClone(destination);
  const {matches,unmatched}=matchNodes(source,result,mapping,strict,nodeIds);
  const actions:UiMotionAction[]=[];
  const missingActions:string[]=[];
  for(const action of source.motion??[]){
    if(nodeIds&&!nodeIds.includes(action.nodeId))continue;
    const targetId=matches.get(action.nodeId);
    if(!targetId){missingActions.push(action.nodeId);continue;}
    actions.push({...structuredClone(action),nodeId:targetId});
  }
  if(strict&&missingActions.length)throw new UiConversionError("Animações sem destino: "+missingActions.join(", "),"UNMAPPED_MOTION");
  const replaced=new Set(actions.map(x=>x.nodeId));
  const retained=mode==="append"?(result.motion??[]):(result.motion??[]).filter(action=>!replaced.has(action.nodeId));
  result.motion=[...retained,...actions];
  if(result.motion.length>250)throw new UiConversionError("O documento excedeu 250 animações.","MOTION_LIMIT");
  // Entire destination is retained except for its motion array.
  try{
    const validated=UiDocumentSchema.parse(result);
    return {data:validated,meta:{engine:"motion-transfer",mode,copiedActions:actions.length,
      preserved:["styles","layout","geometry","interactions","responsive","assets","tokens"],
      warnings:[...(unmatched.length?["Nós sem correspondente: "+unmatched.slice(0,15).join(", ")]:[]),
        ...(missingActions.length?["Animações sem destino ignoradas: "+missingActions.join(", ")]:[])]}};
  }catch(err){
    if(err instanceof z.ZodError)throw new UiConversionError(
      "Animação incompatível com a classe de destino: "+err.issues.map(i=>i.path.join(".")).slice(0,6).join(", "),
      "INCOMPATIBLE_MOTION");
    throw err;
  }
}
