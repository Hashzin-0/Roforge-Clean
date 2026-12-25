"use client";
import Link from "next/link";
import {adminHref} from "@/lib/admin/navigation";
import {useAuthUser} from "@/lib/supabase/use-auth";
export function AdminHeaderLink(){
 const {user}=useAuthUser();
 const role=user?.app_metadata?.roforge_role;
 if(!["owner","admin","moderator","reviewer"].includes(String(role)))return null;
 return <Link href={adminHref("overview")} prefetch={false}>Admin</Link>;
}
