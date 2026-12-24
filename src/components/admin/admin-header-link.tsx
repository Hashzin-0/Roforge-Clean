"use client";
import Link from "next/link";
import {useAuthUser} from "@/lib/supabase/use-auth";
export function AdminHeaderLink(){
 const {user}=useAuthUser();
 const role=user?.app_metadata?.roforge_role;
 if(!["admin","moderator","reviewer"].includes(String(role)))return null;
 return <Link href="/admin">Admin</Link>;
}
