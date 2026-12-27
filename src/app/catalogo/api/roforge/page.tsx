import {CatalogDetailMaterials} from "@/components/catalog/catalog-detail-materials";
import {ApiDirectory} from "@/components/catalog/api-directory";
import {PublishedResourceDetail} from "@/components/catalog/published-resource-detail";
import {getRoforgeApiEndpoints} from "@/lib/catalog";
import {catalogTabHref} from "@/lib/catalog-tabs";
import {apiRouteVersion} from "@/lib/api-contract-model";
import "../api-detail.css";

export const metadata={title:"Roforge API — Operações e contratos"};
export default async function RoforgeApiPage(){
 const entries=await getRoforgeApiEndpoints();
 const operations=entries.flatMap(x=>x.method&&x.endpoint?[{
  slug:x.slug,title:x.title,method:x.method,endpoint:x.endpoint,category:x.category,version:apiRouteVersion(x.endpoint)
 }]:[]);
 const versionCount=new Set(operations.map(x=>x.version).filter(v=>v!=="Sem versão")).size;
 return <PublishedResourceDetail area="api" back={{href:catalogTabHref("apis"),label:"Voltar às APIs",category:"Plataforma Roforge"}} eyebrow="REFERÊNCIA DE INTEGRAÇÃO"
  title="Roforge API" description="Uma só API para o catálogo, a comunidade, os editores e outras integrações do Roforge."
  origin="own" resourceKey="catalog:api:roforge"
  info={[{label:"Operações documentadas",value:operations.length},{label:"Versões documentadas",value:versionCount},{label:"Formato",value:"HTTP / OpenAPI"}]}>
  <CatalogDetailMaterials resourceKey="catalog:api:roforge" materialsTitle="Operações e contratos"><ApiDirectory operations={operations}/></CatalogDetailMaterials>
 </PublishedResourceDetail>;
}
