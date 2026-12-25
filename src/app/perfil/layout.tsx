import type {ReactNode} from "react";
import "../catalog-showcase.css";
import "./profile-preview-shell.css";

export default function ProfileLayout({children}:{children:ReactNode}) {
  return (
    <main className="site-shell profile-page-shell">
      <div className="profile-page-content">{children}</div>
    </main>
  );
}
