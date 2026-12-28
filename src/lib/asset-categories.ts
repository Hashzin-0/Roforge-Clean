export const assetCategories=[
 {slug:"roblox",title:"Roblox",description:"Modelos e módulos de código para Roblox Studio, além de referências do Creator Store."},
 {slug:"3d",title:"Modelos 3D",description:"Objetos, cenários e criaturas tridimensionais."},
 {slug:"2d",title:"Assets 2D",description:"Sprites, tiles, atlas e arte de jogo pronta para uso."},
 {slug:"r6",title:"Rigs R6",description:"Personagens e modelos compatíveis com R6."},
 {slug:"r15",title:"R15 — Rigs e animações",description:"Personagens, rigs e animações compatíveis com R15."},
 {slug:"vfx",title:"VFX",description:"Partículas, explosões, efeitos e flipbooks."},
 {slug:"icons",title:"Ícones",description:"Desenhos individuais para interfaces e HUDs."},
 {slug:"banners",title:"Banners",description:"Faixas e artes de interface."},
 {slug:"ui",title:"UI",description:"Componentes, ícones, HUDs e interfaces."},
 {slug:"ux",title:"UX",description:"Interações, fluxos e padrões de experiência."},
 {slug:"sfx",title:"SFX",description:"Efeitos sonoros."},
 {slug:"music",title:"Músicas",description:"Trilhas e faixas musicais."},
 {slug:"animations",title:"Animações",description:"Movimentos e sequências para rigs e objetos."},
 {slug:"materials",title:"Materiais e texturas",description:"Materiais PBR, decals e texturas."},
 {slug:"maps",title:"Mapas e ambientes",description:"Layouts, biomas, cenários e mapas."},
 {slug:"shaders",title:"Shaders",description:"Recursos e técnicas de efeitos gráficos."}
] as const;
export type AssetCategory=typeof assetCategories[number]["slug"];
