import { StudioWorkspace } from "@/components/editor/studio-workspace";
import { StudioShell } from "@/components/editor/studio-shell";
import { createStudioPreview } from "@/lib/ui/studio-preview";

export const metadata = { title: "Prévia do Estúdio de Interfaces" };

export default function EditorPreviewPage() {
  return <StudioShell preview>
    <div className="editor-route">
      <StudioWorkspace initialDocument={createStudioPreview()}/>
    </div>
  </StudioShell>;
}
