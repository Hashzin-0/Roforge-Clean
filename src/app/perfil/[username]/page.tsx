export const dynamic="force-static";
import {AuthorProfile} from "@/components/community/author-profile";
type Props={params:Promise<{username:string}>};
export default async function Page({params}:Props){const {username}=await params;return <main className="site-shell"><AuthorProfile username={username}/></main>;}
