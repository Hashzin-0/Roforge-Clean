"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {GoogleAuthControl} from "@/components/auth/google-auth-control";

/** Structure ported from the published profile Sites index.html entry. */
export function ProfilePreviewHeader(){
 const pathname=usePathname()??"/perfil";
 const isPublic=pathname!=="/perfil";
 return <header className="preview-header profile-preview-header">
  <Link href="/">ROFORGE <small> / Perfil</small></Link>
  <nav aria-label="Modo do perfil">
   <Link href="/perfil" aria-current={isPublic?undefined:"page"}>Área pessoal</Link>
   <Link href={isPublic?pathname:"/perfil/me"} aria-current={isPublic?"page":undefined}>Perfil público</Link>
   <GoogleAuthControl inline/>
  </nav>
 </header>;
}
