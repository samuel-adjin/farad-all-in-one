import { PassportPhotoTool } from "@/features/image-tools/passport-photo";
import { ResizeImageTool } from "@/features/image-tools/resize-image";
import { CompressTool } from "@/features/pdf-tools/compress";
import { MergeTool } from "@/features/pdf-tools/merge";
import { SignTool } from "@/features/pdf-tools/sign";
import type { LandingTool as LandingToolSpec } from "../registry";

/** Renders the real tool behind a landing page, with its preset applied. */
export function LandingTool({ tool }: { tool: LandingToolSpec }) {
  switch (tool.kind) {
    case "compress-target":
      return <CompressTool targetBytes={tool.targetBytes} />;
    case "resize-target":
      return <ResizeImageTool defaults={{ targetKb: tool.targetKb }} />;
    case "passport":
      return <PassportPhotoTool initialSpecId={tool.specId} />;
    case "merge":
      return <MergeTool />;
    case "compress":
      return <CompressTool />;
    case "sign":
      return <SignTool />;
  }
}
