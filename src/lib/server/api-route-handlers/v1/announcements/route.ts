import {answer} from "@/lib/server/community-phase4-core";
import {getHomeAnnouncements} from "@/lib/server/team-news";
export const dynamic="force-dynamic";
export const runtime="nodejs";
export async function GET(){return answer({announcements:await getHomeAnnouncements()});}
