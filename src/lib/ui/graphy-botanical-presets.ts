import type { GraphyMaterialId } from "./graphy-text-types";
import type { BotanicalKind } from "./graphy-botanical-renderer";
const kinds:Partial<Record<GraphyMaterialId,BotanicalKind>>={
  plantVines:"vines",plantBranches:"branches",plantFlowers:"flowers",plantHedge:"hedge",plantMoss:"moss",plantRoots:"roots"
};
export function botanicalKind(id:GraphyMaterialId):BotanicalKind|undefined {return kinds[id];}
