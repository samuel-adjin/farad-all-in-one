export { SignTool } from "./components/sign-tool";
export { SignFaq, SignHowTo, SignRelatedTools } from "./components/sign-guide";
export { Faq as GuideFaq, HowTo as GuideHowTo, RelatedTools as GuideRelatedTools } from "./components/sign-guide";

// Building blocks reused by Fill & sign.
export { SignDropZone, SignFileBar, SignProblemAlert } from "./components/sign-tool";
export { PageSigner } from "./components/page-signer";
export { SignProcessingCard } from "./components/sign-processing-card";
export { SignSuccessCard } from "./components/sign-success-card";
export { useSignPdf, type SignController, type SignOptions } from "./hooks/use-sign-pdf";
export { SignError } from "./utils/apply-signatures";
export { fitTextRect, pagesWithPlacements, textRectAt, type Placement } from "./utils/placements";
export { SIGN_GUIDE } from "./components/sign-guide";
export { DrawPad } from "./components/draw-pad";
export {
  INK_COLORS,
  renderDrawnSignature,
  renderTypedSignature,
  SIGNATURE_FONTS,
  type RenderedSignature,
} from "./utils/signature-image";
