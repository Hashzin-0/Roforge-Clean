import React from "react";
import { createRoot } from "react-dom/client";
import { StudioWorkspace } from "../../src/components/editor/studio-workspace";
import { createStudioPreview } from "../../src/lib/ui/studio-preview";
import "../../src/app/globals.css";
import "../../src/app/studio-workbench.css";
import "../../src/app/halftone-studio.css";
import "./preview.css";

createRoot(document.getElementById("root")!).render(
  <div className="studio-shell pv-host">
    <div className="studio-site-header"><span className="studio-wordmark">ROFORGE<span>®</span></span>
      <div id="studio-mode-controls"/><div id="studio-view-controls"/></div>
    <StudioWorkspace initialDocument={createStudioPreview()} initialSelectedId="Title"/>
  </div>
);
