import {CatalogNav} from "@/components/catalog/catalog-nav";
import {CommunityShowcaseGallery} from "@/components/community/community-showcase-ui";
export const metadata={title:"Showcase — Roforge",description:"Projetos reais demonstrados por usuários utilizando recursos do Roforge."};
export default function Page(){return <main className="site-shell"><CatalogNav active="showcase"/><CommunityShowcaseGallery/></main>;}
