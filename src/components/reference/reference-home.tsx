import Link from "next/link";
import type {CSSProperties} from "react";
import {ReferenceFooter} from "./reference-footer";
import {ReferenceShell} from "./reference-shell";
import {ReferenceAtmosphere} from "./reference-atmosphere";
import {ReferenceResourceRow} from "./reference-resource-row";
import {ReferenceNumbers} from "./reference-numbers";
import {ReferenceEditor} from "./reference-editor";
import {MorphArrow} from "./morph-arrow";

const tools=[
 ["Editor de interfaces","Monte UIs 2D e 3D e veja ao vivo no Studio.","/engines?tab=interfaces"],
 ["Studio conectado","Envie mudanças direto para o seu jogo.","/catalogo/plugin"],
 ["Assets e shaders","Modelos, texturas e efeitos prontos.","/catalogo/assets"]
];
export function ReferenceHome({counts}:{counts:number[]}){
 return <ReferenceShell variant="home">
  <header className="hero" id="topo">
   <ReferenceAtmosphere variant="home"/>
   <h1><span><i>Construa</i></span><span><i>o impossível.</i></span></h1>
   <div className="lead"><p>A forja de quem cria no Roblox: interfaces 2D e 3D, Studio conectado e uma biblioteca inteira de ferramentas.</p>
    <div className="btns hero-actions"><Link className="btn p mag" href="#estudio">Experimentar o editor</Link><Link className="btn mag" href="/catalogo">Explorar biblioteca</Link></div>
   </div>
  </header>
  <main>
   <section className="s" id="ferramentas"><span className="k rv">Biblioteca</span><h2 className="rv" style={{"--rfref-i":1} as CSSProperties}>Tudo que você precisa. <em>Nada além.</em></h2>
    <div className="tools">{tools.map(([name,desc,href],i)=><ReferenceResourceRow key={name} href={href} index={i}><small>0{i+1}</small><div><h3>{name}</h3><p>{desc}</p></div><span className="ar"><MorphArrow/></span></ReferenceResourceRow>)}</div>
   </section>
   <section className="s" id="estudio"><span className="k rv">Editor ao vivo</span><ReferenceEditor heading/></section>
   <section className="s" id="numeros"><span className="k rv">Em números</span>
    <ReferenceNumbers counts={counts}/>
   </section>
   <section className="s" id="sobre"><span className="k rv">Sobre</span><h2 className="rv">A forja de quem cria no <em>Roblox.</em></h2><p className="rv">Ferramentas, documentação e recursos para desenvolver experiências Roblox.</p></section>
   <section className="s cta"><span className="k rv">Comece agora</span><h2 className="rv">Sua próxima ideia <em>cabe aqui.</em></h2><div className="btns rv"><Link className="btn p mag" href="/catalogo">Abrir a biblioteca</Link></div></section>
  </main>
  <ReferenceFooter home/>
 </ReferenceShell>;
}
