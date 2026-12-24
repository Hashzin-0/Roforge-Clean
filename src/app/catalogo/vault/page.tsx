import {SiteHero} from "@/components/site-hero";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {VaultExplorer} from "@/components/catalog/vault-explorer";
import {getVaultIndex} from "@/lib/resource-catalog";
// Only the small Vault landing page may be rendered at build time.
export const dynamic="force-static";
export const revalidate=false;
export const metadata={title:"Vaults — Catálogo Roforge",description:"Bibliotecas de conhecimento e Vaults, com licença e origem identificadas."};
export default async function VaultPage(){
 const items=await getVaultIndex();
 return <main className="site-shell"><SiteHero eyebrow={<>BIBLIOTECA / VAULTS</>} title={<>Vaults</>} description={<>Bibliotecas de conhecimento com proveniência, autor e condições de acesso claramente identificadas.</>}/><CatalogNav active="vault"/><VaultExplorer items={items}/><footer className="site-footer"><span>ROFORGE / VAULTS</span><span>{items.length} entradas</span></footer></main>;
}
