import type {AssetItem} from "./resource-catalog";
import {openModelUrl} from "./open-models";
import {skyUrl} from "./roblox-assets";
import {sketchfabDownloadInfo} from "./objaverse-assets";

export function assetDownloadInfo(item:AssetItem){
 const remote=item.remote;
 if(remote?.provider==="member")return {slug:item.slug,author:item.author,license:item.license,sourceUrl:item.sourceUrl,
  downloads:[{format:item.format.toLowerCase(),url:"/api/v3.5/assets/"+item.slug+"/download",method:"GET",...(remote.textures?{modelSha256:remote.sha256}:{sha256:remote.sha256}),bytes:item.sizeBytes}]};
 if(remote?.provider==="ambientcg")return {slug:item.slug,author:item.author,license:item.license,sourceUrl:item.sourceUrl,
  downloads:[{format:"zip",url:"/api/v3.5/assets/"+item.slug+"/download",method:"GET",bytes:item.sizeBytes}],
  instructions:"Pacote original ambientCG, servido sob demanda na fonte. Não é um arquivo Roblox nativo."};
 if(remote?.provider==="open-library")return {slug:item.slug,license:item.license,author:item.author,sourceUrl:item.sourceUrl,
  originalUrl:openModelUrl(remote),downloads:[{format:"glb",url:"/api/v3.5/assets/"+item.slug+"/download",method:"GET",bytes:remote.bytes}],
  ...(remote.source==="papy"?{gitBlobSha1:remote.id}:{sourceArtifactId:remote.id})};
 if(remote?.provider==="skyrally")return {slug:item.slug,license:item.license,author:item.author,sourceUrl:item.sourceUrl,
  downloads:[{format:"glb",url:"/api/v3.5/assets/"+item.slug+"/download",method:"GET",sha256:remote.sha256,bytes:remote.bytes}],
  originalUrl:skyUrl(remote.path)};
 if(remote?.provider==="roblox-store")return {slug:item.slug,license:item.license,author:item.author,sourceUrl:item.sourceUrl,
  instructions:"Referência do Creator Store. A disponibilidade gratuita no Studio não concede redistribuição externa. Consulte a página original e as permissões do autor.",
  studioImport:{assetId:remote.assetId,method:"AssetService:LoadAssetAsync",
   requirements:"Habilite AllowInsertFreeAssets quando aplicável e respeite as permissões do criador da experiência.",
   documentation:"https://create.roblox.com/docs/reference/engine/classes/AssetService"}};
 if(remote?.provider==="sketchfab")return {slug:item.slug,license:item.license,author:item.author,...sketchfabDownloadInfo(remote)};
 if(remote?.provider==="kim")return {slug:item.slug,license:item.license,author:item.author,sourceUrl:item.sourceUrl,
  downloads:remote.downloads.map(d=>({...d,method:"GET"}))};
 if(remote)return {slug:item.slug,license:item.license,author:item.author,sourceUrl:item.sourceUrl,
  instructions:"Abra a página original e use a opção de download da plataforma. Pode exigir conta, aceite de licença ou interação do usuário. O arquivo direto não foi verificado."};
 return {slug:item.slug,license:item.license,author:item.author,sourceUrl:item.sourceUrl,
  downloadUrl:item.downloadUrl?"/api/v3.5/assets/"+item.slug+"/download":undefined,
  downloadParts:item.downloadParts?.map((p,i)=>({label:p.label,url:"/api/v3.5/assets/"+item.slug+"/download?part="+(i+1)}))};
}
