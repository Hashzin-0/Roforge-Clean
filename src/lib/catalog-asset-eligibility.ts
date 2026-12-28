/** Apply to catalogue payloads, never to thumbnails of otherwise valid assets. */
type AssetMetadata = {
 slug:string;
 title:string;
 description:string;
 format:string;
 tags:readonly string[];
};

const normalize=(value:string)=>value.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const imageOnly=/^(?:avif|bmp|gif|heic|jpeg|jpg|png|svg|tiff?|webp)$/i;
const referenceTag=/^(?:referencia visual|visual reference|imagem de referencia|reference image|screenshot|captura de tela|concept art|mockup|fundo fotografico|stock photo(?:graphy)?|pintura manual)$/;
const referenceDescription=/^(?:(?:imagem|foto|captura|render)\s+(?:apenas\s+)?(?:de referencia|ilustrativ[ao])\b|(?:reference image|reference photo|screenshot|mockup only|stock photograph(?:y)?)\b)/;

/** Native catalogue policy: inspiration and stock imagery are not game assets.
 * Sprite sheets, textures, decals, vector art and purpose-built UI/game art remain
 * valid, even as individual raster files. A raster preview is not the payload.
 */
export function isCatalogueAsset(item:AssetMetadata):boolean{
 if(!imageOnly.test(item.format.trim()))return true; // GLB/RBXMX, packaged art, sound etc.
 if(item.slug.startsWith("showcase-")||item.tags.some(tag=>referenceTag.test(normalize(tag))))return false;
 return !referenceDescription.test(normalize(item.description))&&!referenceDescription.test(normalize(item.title));
}
