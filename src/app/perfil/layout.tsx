import type {ReactNode} from "react";
import {ReferenceNav} from "@/components/reference/reference-shell";
import "../reference-catalog.css";
import "../catalog-showcase.css";
import "./profile-preview-shell.css";

export default function ProfileLayout({children}:{children:ReactNode}) {
 return <div className="profile-page-shell">
  <header className="rf-catalog-reference ready profile-catalog-header"><ReferenceNav variant="catalog" catalogActive={false}/></header>
  <main id="inicio" className="profile-page-content">{children}</main>
 </div>;
}
