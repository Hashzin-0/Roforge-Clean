import {SectionTitle} from "@/components/ui/section-title";
import {catalogTabHref} from "@/lib/catalog-tabs";
import Link from "next/link";
import type {CSSProperties} from "react";
import {ReferenceFooter} from "./reference-footer";
import {ReferenceShell} from "./reference-shell";
import {ReferenceAtmosphere} from "./reference-atmosphere";
import {ReferenceResourceRow} from "./reference-resource-row";
import {ReferenceNumbers} from "./reference-numbers";
import {ReferenceEditor} from "./reference-editor";
import {MorphArrow} from "./morph-arrow";
import {ElasticLabel} from "@/components/ui/elastic-label";

const tools=[
 ["Editor de interfaces","Monte UIs 2D e 3D e veja ao vivo no Studio.","/engines?tab=interfaces"],
 ["Studio conectado","Envie mudanças direto para o seu jogo.",catalogTabHref("plugins")],
 ["Assets e shaders","Modelos, texturas e efeitos prontos.",catalogTabHref("assets")]
];
export function ReferenceHome({counts}:{counts:number[]}){
 return <ReferenceShell variant="home">
  <header className="hero" id="topo">
   <ReferenceAtmosphere variant="home"/>
   <h1><span><i>Construa</i></span><span><i><ElasticLabel heading ambient>o impossível.</ElasticLabel></i></span></h1>
   <div className="lead"><p>A forja de quem cria no Roblox: interfaces 2D e 3D, Studio conectado e uma biblioteca inteira de ferramentas.</p>
    <div className="btns hero-actions"><Link className="btn p mag" href="#estudio" aria-label="Experimentar o editor"><ElasticLabel>Experimentar o editor</ElasticLabel></Link><Link className="btn mag" href="/catalogo" aria-label="Explorar biblioteca"><ElasticLabel>Explorar biblioteca</ElasticLabel></Link></div>
   </div>
  </header>
  <main>
   <section className="s" id="ferramentas"><span className="k rv"><SectionTitle>Biblioteca</SectionTitle></span><h2 className="rv" style={{"--rfref-i":1} as CSSProperties}>Tudo que você precisa. <em><ElasticLabel heading ambient>Nada além.</ElasticLabel></em></h2>
    <div className="tools">{tools.map(([name,desc,href],i)=><ReferenceResourceRow key={name} href={href} index={i} title={name} description={desc}><span className="ar"><MorphArrow/></span></ReferenceResourceRow>)}</div>
   </section>
   <section className="s" id="estudio"><span className="k rv"><SectionTitle elastic>Editor ao vivo</SectionTitle></span><ReferenceEditor heading/></section>
   <section className="s" id="numeros"><span className="k rv"><SectionTitle elastic>Em números</SectionTitle></span>
    <ReferenceNumbers counts={counts}/>
   </section>
   <section className="s" id="sobre"><span className="k rv"><SectionTitle>Sobre</SectionTitle></span><h2 className="rv">A forja de quem cria no <em><ElasticLabel heading ambient>Roblox</ElasticLabel>.</em></h2><p className="rv">Ferramentas, documentação e recursos para desenvolver experiências Roblox.</p></section>
   <section className="s cta"><span className="k rv"><SectionTitle>Comece agora</SectionTitle></span><h2 className="rv">Sua próxima ideia <em><ElasticLabel heading ambient>cabe aqui.</ElasticLabel></em></h2><div className="btns rv"><Link className="btn p mag" href="/catalogo" aria-label="Abrir a biblioteca"><ElasticLabel>Abrir a biblioteca</ElasticLabel></Link></div></section>
  </main>
  <ReferenceFooter top="#topo"/>
 </ReferenceShell>;
}

