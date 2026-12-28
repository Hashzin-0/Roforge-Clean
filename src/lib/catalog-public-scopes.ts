import type {HypeKind} from "./catalog-hype";

export const pluginShelfTag="catalogo:plugins";
export const communityShelvesTag=(kind:HypeKind)=>"catalogo:community-shelves:"+kind;
export const communityThemePagesTag=(kind:HypeKind)=>"catalogo:community-theme-pages:"+kind;
export const communityThemePageTag=(kind:HypeKind,theme:string)=>communityThemePagesTag(kind)+":"+theme;
export const publicHypeTag=(kind:HypeKind)=>"catalogo:hype:"+kind;
