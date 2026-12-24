import Link from "next/link";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {getCatalogIndex} from "@/lib/catalog";

export const metadata = {title: "Roforge API — Endpoints"};
export default async function RoforgeApiPage() {
 const entries = (await getCatalogIndex("api")).filter(item => item.origin === "own");
 const categories = [...new Set(entries.map(item => item.category))].sort();
 return <main className="site-shell"><CatalogNav active="api"/><h1>Roforge API</h1>
  <p><Link href="/api/v0.5/docs/openapi">Contrato OpenAPI</Link> · <Link href="/api/v0.5/docs/examples">Exemplos de requisições e respostas</Link></p>
  <div className="catalog-layout"><nav className="catalog-sidebar" aria-label="Categorias de endpoints">{categories.map(category => <a key={category} href={"#"+encodeURIComponent(category)}>{category}</a>)}</nav>
  <div>{categories.map(category => <section key={category} id={category}><h2>{category}</h2><ul>{entries.filter(item => item.category === category).map(item => <li key={item.slug}><Link href={"/catalogo/api/"+item.slug}><code>{item.method} {item.endpoint}</code> · {item.title}</Link></li>)}</ul></section>)}</div></div></main>;
}
