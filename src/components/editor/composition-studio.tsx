"use client";
import {FloatingField} from "@/components/ui/floating-field";

import { useMemo, useState } from "react";
import { components, getComponentProperties } from "@/lib/registry/components";
import { addChild, createNodeForClass, findNode, findParentId, getRobloxPropertyDefault } from "@/lib/ui/editor-document";
import { alignNodes, distributeNodes, type Alignment } from "@/lib/ui/composition";
import { bindDesignToken, createDesignToken, deleteDesignToken, unbindDesignToken, updateDesignToken } from "@/lib/ui/design-tokens";
import { createReusableComponent, detachComponent, instantiateComponent, saveComponentVariant, switchComponentVariant, updateComponentVariantFromInstance } from "@/lib/ui/component-library";
import { exportPortableLibrary, importPortableLibrary } from "@/lib/ui/library-transfer";
import { matchesRobloxPropertyType, type RobloxPropertyValue } from "@/lib/ui/roblox-values";
import type { UiDocument, UiNode } from "@/lib/ui/schema";

type Props = {
  document: UiDocument;
  selected: UiNode;
  selectedIds: string[];
  commit: (document: UiDocument) => void;
  select: (id: string) => void;
  createId: () => string;
  changeProperty: (name: string, value: RobloxPropertyValue) => void;
};

function hex(value: RobloxPropertyValue | undefined): string {
  if (typeof value !== "object" || value.type !== "Color3") return "#ffffff";
  return "#" + [value.r, value.g, value.b].map((channel) => Math.round(channel * 255).toString(16).padStart(2, "0")).join("");
}
function fromHex(value: string): RobloxPropertyValue {
  return { type: "Color3", r: parseInt(value.slice(1, 3), 16) / 255,
    g: parseInt(value.slice(3, 5), 16) / 255, b: parseInt(value.slice(5, 7), 16) / 255 };
}
function allowedParent(document: UiDocument, selected: UiNode, childClass: string): string | undefined {
  let id: string | undefined = selected.id;
  const child = components.find((item) => item.className === childClass);
  while (id) {
    const parent = findNode(document.root, id);
    const base = components.find((item) => item.className === parent?.className);
    if (parent?.className === "ScreenGui" && getComponentProperties(childClass).some((item) => item.name === "Position")) return id;
    if (parent && child?.parentClasses.some((kind) => kind === parent.className || base?.inherits?.includes(kind))) return id;
    id = findParentId(document.root, id);
  }
  return undefined;
}

export function CompositionStudio({ document, selected, selectedIds, commit, select, createId, changeProperty }: Props) {
  const [spacing, setSpacing] = useState(12);
  const [tokenName, setTokenName] = useState("Cor principal");
  const [tokenProperty, setTokenProperty] = useState("BackgroundColor3");
  const [componentName, setComponentName] = useState("Componente");
  const [variantName, setVariantName] = useState("Alternativa");
  const [libraryId, setLibraryId] = useState("");
  const [libraryVariantId, setLibraryVariantId] = useState("");
  const [feedback, setFeedback] = useState("");
  const [textureWidth, setTextureWidth] = useState(64);
  const [textureHeight, setTextureHeight] = useState(64);
  const selectedIsVisual = Boolean(selected.properties.Position && selected.properties.Size);
  const selectedRef = selected.editorData?.componentRef;
  const component = document.componentDefinitions?.find((item) => item.id === selectedRef?.definitionId);
  const propertyDefs = useMemo(() => getComponentProperties(selected.className)
    .filter((property) => ["Color3", "number", "UDim", "UDim2", "string"].includes(property.type)), [selected.className]);
  const tokenPropertyDefinition = propertyDefs.find((item) => item.name === tokenProperty) ?? propertyDefs[0];
  const tokenCandidates = (document.tokens ?? []).filter((token) =>
    tokenPropertyDefinition && matchesRobloxPropertyType(tokenPropertyDefinition.type, token.value));
  const targetLibrary = document.componentDefinitions?.find((item) => item.id === libraryId) ?? document.componentDefinitions?.[0];
  const targetVariant = targetLibrary?.variants.find((item) => item.id === libraryVariantId) ?? targetLibrary?.variants[0];
  const canAlign = selectedIds.filter((id) => id !== document.root.id).length >= 2 &&
    selectedIds.filter((id) => id !== document.root.id).every((id) => findParentId(document.root, id) === findParentId(document.root, selectedIds.find((item) => item !== document.root.id) ?? ""));
  const apply = (next: UiDocument, message?: string) => {
    if (next !== document) { commit(next); setFeedback(message ?? "Alteração aplicada."); }
    else setFeedback("Não foi possível aplicar a operação à seleção.");
  };
  const makeToken = () => {
    if (!tokenPropertyDefinition || !tokenName.trim()) return;
    const id = createId();
    const value = selected.properties[tokenPropertyDefinition.name] ??
      getRobloxPropertyDefault(tokenPropertyDefinition, selected.className);
    apply(bindDesignToken(createDesignToken(document, { id, name: tokenName.trim(), value }), selected.id, tokenPropertyDefinition.name, id), "Token criado e vinculado.");
  };
  const applyTokenBinding = (tokenId: string) => {
    if (!tokenPropertyDefinition) return;
    apply(tokenId ? bindDesignToken(document, selected.id, tokenPropertyDefinition.name, tokenId) :
      unbindDesignToken(document, selected.id, tokenPropertyDefinition.name), "Vínculo de token atualizado.");
  };
  const createComponent = () => {
    if (!selectedIsVisual || !componentName.trim()) return;
    apply(createReusableComponent(document, selected.id, createId(), createId(), componentName.trim()), "Componente salvo na biblioteca.");
  };
  const addVariant = () => {
    if (!component || !variantName.trim()) return;
    apply(saveComponentVariant(document, component.id, selected.id, createId(), variantName.trim()), "Variante criada.");
  };
  const insertLibrary = () => {
    if (!targetLibrary || !targetVariant) return;
    const parent = allowedParent(document, selected, targetVariant.root.className);
    if (!parent) { setFeedback("Selecione um contêiner compatível para inserir."); return; }
    const result = instantiateComponent(document, parent, targetLibrary.id, targetVariant.id, createId);
    if (result.nodeId) { commit(result.document); select(result.nodeId); setFeedback("Instância inserida."); }
    else setFeedback("Não foi possível inserir o componente.");
  };
  const createOverlay = () => {
    if (!selectedIsVisual || selected.className === "ViewportFrame") return;
    const id = createId();
    const overlay = createNodeForClass("ImageLabel", id);
    overlay.name = "TextureOverlay";
    overlay.properties = { ...overlay.properties,
      Position: { type: "UDim2", x: { scale: 0, offset: 0 }, y: { scale: 0, offset: 0 } },
      Size: { type: "UDim2", x: { scale: 1, offset: 0 }, y: { scale: 1, offset: 0 } },
      AnchorPoint: { type: "Vector2", x: 0, y: 0 },
      BackgroundTransparency: 1,
      ScaleType: { type: "EnumItem", enumType: "ScaleType", value: "Tile" },
      TileSize: { type: "UDim2", x: { scale: 0, offset: textureWidth }, y: { scale: 0, offset: textureHeight } }
    };
    commit(addChild(document, selected.id, overlay));
    select(id);
    setFeedback("Sobreposição criada. Informe o asset ID em Image.");
  };
  const setTiling = () => changeProperty("TileSize", { type: "UDim2",
    x: { scale: 0, offset: Math.max(1, textureWidth) }, y: { scale: 0, offset: Math.max(1, textureHeight) } });
  const isText = components.find((item) => item.className === selected.className)?.inherits?.includes("GuiText") ?? false;
  const isImage = ["ImageLabel", "ImageButton"].includes(selected.className);
  const token = document.tokens?.find((item) => item.id === selected.editorData?.tokenBindings?.[tokenPropertyDefinition?.name ?? ""]);
  const textOptions = (name: string) => getComponentProperties(selected.className).find((item) => item.name === name)?.enumOptions ?? [];
  const setEnum = (name: string, type: string, value: string) => changeProperty(name, { type: "EnumItem", enumType: type, value });

  return <>
    {canAlign ? <section className="roforge-inspector-section">
      <div className="roforge-section-title">Composição · alinhamento</div>
      <div className="roforge-composition-actions">
        {([["left", "Esquerda"], ["centerX", "Centro X"], ["right", "Direita"], ["top", "Topo"], ["centerY", "Centro Y"], ["bottom", "Base"]] as [Alignment, string][])
          .map(([direction, label]) => <button type="button" key={direction} onClick={() => apply(alignNodes(document, selectedIds, direction))}>{label}</button>)}
        <button type="button" onClick={() => apply(distributeNodes(document, selectedIds, "horizontal"))}>Distribuir X</button>
        <button type="button" onClick={() => apply(distributeNodes(document, selectedIds, "vertical"))}>Distribuir Y</button>
      </div>
      <div className="roforge-composition-inline"><FloatingField label="Espaçamento (px)" type="number" min="0" max="2000" value={spacing} onChange={(event) => setSpacing(Number(event.target.value))}/>
        <button type="button" onClick={() => apply(distributeNodes(document, selectedIds, "horizontal", spacing))}>Aplicar X</button>
        <button type="button" onClick={() => apply(distributeNodes(document, selectedIds, "vertical", spacing))}>Aplicar Y</button>
      </div>
      <p className="roforge-inspector-description">Alinhe elementos irmãos. As proporções Scale e Offset continuam editáveis.</p>
    </section> : null}

    <section className="roforge-inspector-section">
      <div className="roforge-section-title">Biblioteca de componentes</div>
      {selectedIsVisual ? <div className="roforge-composition-inline">
        <input aria-label="Nome do componente" value={componentName} maxLength={80} onChange={(event) => setComponentName(event.target.value)} />
        <button type="button" onClick={createComponent}>Criar</button>
      </div> : null}
      {component && selectedRef ? <>
        <div className="roforge-composition-inline">
          <select aria-label="Variante ativa" value={selectedRef.variantId} onChange={(event) =>
            apply(switchComponentVariant(document, selected.id, event.target.value, createId), "Variante aplicada.")}>
            {component.variants.map((variant) => <option key={variant.id} value={variant.id}>{variant.name}</option>)}
          </select>
          <button type="button" onClick={() => apply(updateComponentVariantFromInstance(document, selected.id, createId), "Variante salva e sincronizada.")}>Atualizar</button>
        </div>
        <div className="roforge-composition-inline">
          <input aria-label="Nome da nova variante" value={variantName} maxLength={80} onChange={(event) => setVariantName(event.target.value)} />
          <button type="button" onClick={addVariant}>Nova variante</button>
        </div>
        <button type="button" className="roforge-composition-link" onClick={() => apply(detachComponent(document, selected.id), "Instância desvinculada.")}>Desvincular instância</button>
      </> : null}
      <div className="roforge-composition-inline">
        <button type="button" onClick={() => {
          const blob = new Blob([exportPortableLibrary(document)], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const anchor = window.document.createElement("a");
          anchor.href = url;
          anchor.download = "RoforgeComponentLibrary.json";
          anchor.click();
          URL.revokeObjectURL(url);
          setFeedback("Biblioteca exportada em JSON.");
        }}>Exportar biblioteca</button>
        <label className="roforge-composition-link">Importar biblioteca
          <input className="sr-only" type="file" accept=".json,application/json" aria-label="Importar biblioteca JSON"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              if (!file.name.toLowerCase().endsWith(".json") || file.size > 36 * 1024 * 1024) {
                setFeedback("Use um arquivo .json de até 36 MB.");
                return;
              }
              try {
                const incoming: unknown = JSON.parse(await file.text());
                apply(importPortableLibrary(document, incoming, createId), "Biblioteca validada e importada.");
              } catch (error) {
                setFeedback(error instanceof Error ? error.message : "Falha ao importar a biblioteca.");
              }
            }} />
        </label>
      </div>
      {targetLibrary && targetVariant ? <>
        <div className="roforge-composition-inline">
          <select aria-label="Componente da biblioteca" value={targetLibrary.id} onChange={(event) => { setLibraryId(event.target.value); setLibraryVariantId(""); }}>
            {(document.componentDefinitions ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <select aria-label="Variante para inserir" value={targetVariant.id} onChange={(event) => setLibraryVariantId(event.target.value)}>
            {targetLibrary.variants.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </div>
        <button type="button" className="roforge-image-import" onClick={insertLibrary}>Inserir componente</button>
      </> : <p className="roforge-inspector-description">Salve uma seleção para criar instâncias reutilizáveis com variantes.</p>}
    </section>

    <section className="roforge-inspector-section">
      <div className="roforge-section-title">Design Tokens</div>
      <select aria-label="Propriedade do token" value={tokenPropertyDefinition?.name ?? ""} onChange={(event) => setTokenProperty(event.target.value)}>
        {propertyDefs.map((property) => <option key={property.name} value={property.name}>{property.name}</option>)}
      </select>
      <div className="roforge-composition-inline">
        <input aria-label="Nome do novo token" value={tokenName} maxLength={80} onChange={(event) => setTokenName(event.target.value)} />
        <button type="button" disabled={!tokenPropertyDefinition} onClick={makeToken}>Criar token</button>
      </div>
      {tokenPropertyDefinition ? <select aria-label="Aplicar token" value={token?.id ?? ""} onChange={(event) => applyTokenBinding(event.target.value)}>
        <option value="">Sem token vinculado</option>
        {tokenCandidates.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
      </select> : null}
      {token ? <div className="roforge-composition-inline">
        <strong>{token.name}</strong>
        {typeof token.value === "object" && token.value.type === "Color3"
          ? <input aria-label="Editar cor compartilhada" type="color" value={hex(token.value)}
              onChange={(event) => apply(updateDesignToken(document, token.id, fromHex(event.target.value)), "Token propagado.")} />
          : typeof token.value === "number"
          ? <input aria-label="Editar valor compartilhado" type="number" step="any" value={token.value}
              onChange={(event) => { if (event.target.value !== "") apply(updateDesignToken(document, token.id, Number(event.target.value)), "Token propagado."); }} />
          : null}
        <button type="button" onClick={() => apply(deleteDesignToken(document, token.id), "Token excluído; estilos preservados.")}>Excluir</button>
      </div> : null}
      <p className="roforge-inspector-description">Tokens vinculados propagam valores às instâncias e são materializados na exportação .rbxmx.</p>
    </section>

    {isText ? <section className="roforge-inspector-section">
      <div className="roforge-section-title">Typography Studio</div>
      <div className="roforge-composition-inline">
        <FloatingField label="Tamanho" type="number" min="1" max="1000" value={typeof selected.properties.TextSize === "number" ? selected.properties.TextSize : 14} onChange={(event) => changeProperty("TextSize", Number(event.target.value))}/>
        <FloatingField label="Altura de linha" type="number" min="0.5" max="4" step="0.05" value={typeof selected.properties.LineHeight === "number" ? selected.properties.LineHeight : 1} onChange={(event) => changeProperty("LineHeight", Number(event.target.value))}/>
      </div>
      <div className="roforge-composition-inline">
        <label><input type="checkbox" checked={selected.properties.TextScaled === true} onChange={(event) => changeProperty("TextScaled", event.target.checked)} /> Autoescala</label>
        <label><input type="checkbox" checked={selected.properties.TextWrapped === true} onChange={(event) => changeProperty("TextWrapped", event.target.checked)} /> Quebrar linhas</label>
        <label><input type="checkbox" checked={selected.properties.RichText === true} onChange={(event) => changeProperty("RichText", event.target.checked)} /> RichText</label>
      </div>
      {textOptions("Font").length ? <label>Fonte
        <select aria-label="Fonte Roblox" value={typeof selected.properties.Font === "object" && selected.properties.Font.type === "EnumItem" ? selected.properties.Font.value : "Legacy"}
          onChange={(event) => setEnum("Font", "Font", event.target.value)}>
          {textOptions("Font").map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </label> : null}
      <div className="roforge-composition-inline">
        {(["TextXAlignment", "TextYAlignment"] as const).map((property) =>
          <label key={property}>{property === "TextXAlignment" ? "Horizontal" : "Vertical"}
            <select value={typeof selected.properties[property] === "object" && selected.properties[property].type === "EnumItem" ? selected.properties[property].value : property === "TextXAlignment" ? "Center" : "Center"}
              onChange={(event) => setEnum(property, property, event.target.value)}>
              {textOptions(property).map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>)}
      </div>
    </section> : null}

    {isImage ? <section className="roforge-inspector-section">
      <div className="roforge-section-title">Texture Studio</div>
      <label><input type="checkbox" checked={typeof selected.properties.ScaleType === "object" && selected.properties.ScaleType.type === "EnumItem" && selected.properties.ScaleType.value === "Tile"}
        onChange={(event) => setEnum("ScaleType", "ScaleType", event.target.checked ? "Tile" : "Stretch")} /> Repetir textura (Tile)</label>
      <div className="roforge-composition-inline">
        <FloatingField label="Ladrilho X" type="number" min="1" max="2048" value={textureWidth} onChange={(event) => setTextureWidth(Number(event.target.value))}/>
        <FloatingField label="Ladrilho Y" type="number" min="1" max="2048" value={textureHeight} onChange={(event) => setTextureHeight(Number(event.target.value))}/>
        <button type="button" onClick={setTiling}>Aplicar</button>
      </div>
      <label>Transparência <input aria-label="Transparência da textura" type="range" min="0" max="1" step="0.05"
        value={typeof selected.properties.ImageTransparency === "number" ? selected.properties.ImageTransparency : 0}
        onChange={(event) => changeProperty("ImageTransparency", Number(event.target.value))} /></label>
      <label>Colorização <input aria-label="Cor da textura" type="color" value={hex(selected.properties.ImageColor3)}
        onChange={(event) => changeProperty("ImageColor3", fromHex(event.target.value))} /></label>
      <p className="roforge-inspector-description">Use Image para vincular o asset Roblox; a textura repetida usa ScaleType e TileSize nativos.</p>
    </section> : selectedIsVisual && selected.className !== "ViewportFrame" ? <section className="roforge-inspector-section">
      <div className="roforge-section-title">Texture Studio</div>
      <div className="roforge-composition-inline">
        <FloatingField label="Ladrilho X" type="number" min="1" max="2048" value={textureWidth} onChange={(event) => setTextureWidth(Number(event.target.value))}/>
        <FloatingField label="Ladrilho Y" type="number" min="1" max="2048" value={textureHeight} onChange={(event) => setTextureHeight(Number(event.target.value))}/>
      </div>
      <button type="button" className="roforge-image-import" onClick={createOverlay}>Adicionar sobreposição de textura</button>
    </section> : null}
    {feedback ? <p role="status" className="roforge-inspector-description">{feedback}</p> : null}
  </>;
}
