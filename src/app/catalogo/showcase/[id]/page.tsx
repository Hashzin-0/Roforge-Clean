export const dynamic="force-static";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {CommunityShowcaseDetail} from "@/components/community/community-showcase-ui";
type Props={params:Promise<{id:string}>};
export default async function Page({params}:Props){const {id}=await params;return <main className="site-shell"><CatalogNav active="showcase"/><CommunityShowcaseDetail id={id}/></main>;}
