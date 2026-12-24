import {z} from "zod";
export const Availability=z.enum(["available","development","soon"]);
export type Availability=z.infer<typeof Availability>;
export const availabilityLabel=(status:Availability)=>status==="development"?"Em desenvolvimento":status==="soon"?"Em breve":"Disponível";
export const isDownloadEnabled=(status:Availability)=>status==="available";
export const enginePreviews={
 "editor-jogo":{slug:"editor-jogo",title:"EditorJogo",availability:"development" as const,
  description:"Editor modular de parâmetros dentro do jogo Roblox. Crie controles vinculados a módulos e dados tipados para alterar loot, economia, NPCs, missões e regras sem modificar o código nem solicitar IA a cada ajuste.",
  features:["Interface de configuração integrada ao jogo","Bindings tipados para módulos e atributos","Tabelas de loot e regras procedurais","Persistência, validação e permissões no servidor"]},
 "geracao-3d":{slug:"geracao-3d",title:"Geração3D",availability:"soon" as const,
  description:"Geração futura de modelos tridimensionais de qualquer tipo: personagens, objetos, estruturas e cenários, com integração ao Roblox Studio.",
  features:["Objetos e cenários 3D","Personagens e props","Geometria e materiais","Exportação futura ao Roblox Studio"]}
};
export type EngineSlug=keyof typeof enginePreviews;
export const enginePreview=(slug:string)=>Object.prototype.hasOwnProperty.call(enginePreviews,slug)?enginePreviews[slug as EngineSlug]:null;
