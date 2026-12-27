import type {ShelfPreview} from "./catalog-shelf-pagination";

export const officialStudioPlugin={
 slug:"roforge-studio",
 href:"/catalogo/plugin/roforge-studio",
 title:"Roforge Studio",
 description:"Plugin oficial do Roforge para conectar o Roblox Studio ao editor e ao catálogo.",
 category:"Roblox Studio",
 origin:"own",
 author:"Roforge",
 tags:["Roblox Studio","Integração"],
 sourceUrl:"https://github.com/Hashzin-0/Roforge-Clean/tree/main/plugins/roforge-studio",
 resourceKey:"catalog:plugin:roforge-studio",
 availability:"development",
} as const satisfies Omit<ShelfPreview,"tags">&{slug:string;tags:readonly string[]};

export function officialStudioPreview():ShelfPreview{
 return {...officialStudioPlugin,tags:[...officialStudioPlugin.tags]};
}
