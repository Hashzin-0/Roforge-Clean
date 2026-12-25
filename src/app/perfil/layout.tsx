import type {ReactNode} from "react";
import {ProfilePreviewHeader} from "@/components/profile/profile-preview-header";
import "../catalog-showcase.css";
import "./profile-preview-shell.css";

export default function ProfileLayout({children}:{children:ReactNode}) {
 return <div className="profile-page-shell">
  <ProfilePreviewHeader/>
  <main id="inicio" className="profile-page-content">{children}</main>
 </div>;
}
