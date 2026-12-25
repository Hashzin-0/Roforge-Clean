import type {ReactNode} from "react";
import "../reference-catalog.css";
import "../catalog-showcase.css";
import "./profile-preview-shell.css";

export default function ProfileLayout({children}:{children:ReactNode}) {
 return <div className="profile-page-shell">
  <main id="inicio" className="profile-page-content">{children}</main>
 </div>;
}
