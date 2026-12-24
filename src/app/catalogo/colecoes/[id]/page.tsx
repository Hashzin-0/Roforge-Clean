export const dynamic="force-static";
import {CatalogNav} from "@/components/catalog/catalog-nav";
import {CommunityCollectionDetail} from "@/components/community/community-collections-ui";
type Props={params:Promise<{id:string}>};
export default async function Page({params}:Props){const {id}=await params;return <main className="site-shell"><CatalogNav active="colecoes"/><CommunityCollectionDetail id={id}/></main>;}
