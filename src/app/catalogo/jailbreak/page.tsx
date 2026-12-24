import {SiteHero} from "@/components/site-hero";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {JailbreakExplorer} from "@/components/catalog/jailbreak-explorer";
import {getJailbreakIndex} from "@/lib/jailbreaks";
export const metadata={title:"Jailbreaks de LLMs — Catálogo Roforge",description:"Pesquisa e classificação de jailbreaks e prompt injection, com referências, defesa e contexto de avaliação."};
export default function JailbreakPage(){
 const items=getJailbreakIndex();
 return <main className="site-shell"><SiteHero eyebrow={<>BIBLIOTECA / JAILBREAKS</>} title={<>Jailbreaks de LLMs</>} description={<>Acervo de técnicas documentadas de ataque e testes de robustez. Cada registro informa autoria, fonte, categoria e estratégias de defesa. Não há execução automática de prompts ou validação de sucesso.</>}/><CatalogNav active="jailbreak"/><JailbreakExplorer items={items}/><footer className="site-footer"><span>ROFORGE / JAILBREAKS</span><span>{items.length} registros documentados</span></footer></main>;
}
