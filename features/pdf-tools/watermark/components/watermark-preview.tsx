"use client";

import type { CSSProperties } from "react";
import { PageImage } from "@/features/pdf-tools/shared/components/page-image";
import type { PageThumbnails, PreviewFile } from "@/features/pdf-tools/shared/hooks/use-page-thumbnails";
import type { WatermarkLogoFile } from "../hooks/use-watermark";
import { COLORS, type WatermarkOptions } from "../utils/watermark";

type WatermarkPreviewProps = {
  file: PreviewFile;
  options: WatermarkOptions;
  pageCount: number;
  logo: WatermarkLogoFile | null;
  thumbnails: PageThumbnails;
};

/** Sizes are scaled against a US Letter page (612 pt wide); placement is indicative, the PDF is the source of truth. */
const PREVIEW_PAGE_WIDTH_PT = 612;
const TILE_COUNT = 36;

export function WatermarkPreview({ file, options, pageCount, logo, thumbnails }: WatermarkPreviewProps) {
  const pageIndex = Math.min(Math.max(1, Number.isInteger(options.firstPage) ? options.firstPage : 1), pageCount) - 1;
  const [r, g, b] = COLORS[options.color].rgb;
  const opacity = Number.isFinite(options.opacity) ? options.opacity / 100 : 0.3;
  const showLogo = options.kind === "logo" && logo !== null;
  const showText = options.kind === "text" && options.text.trim() !== "";

  const itemStyle: CSSProperties = showLogo
    ? { width: `${Number.isFinite(options.logoScale) ? options.logoScale : 40}cqw` }
    : {
        // Ink colour taken from the chosen swatch so the preview matches the PDF.
        color: `rgb(${r * 255} ${g * 255} ${b * 255})`,
        fontSize: `${((Number.isFinite(options.fontSize) ? options.fontSize : 60) / PREVIEW_PAGE_WIDTH_PT) * 100}cqw`,
      };

  const item = showLogo ? (
    // eslint-disable-next-line @next/next/no-img-element -- a local object URL; next/image can't optimise it.
    <img src={logo.url} alt="" style={itemStyle} className="block max-w-none" />
  ) : (
    <span style={itemStyle} className="block font-bold leading-none whitespace-nowrap">
      {options.text}
    </span>
  );

  return (
    <figure className="m-0 grid justify-items-center gap-2">
      <div
        className="relative w-full max-w-[220px] overflow-hidden rounded-sm border border-border shadow-sm"
        style={{ containerType: "inline-size" }}
      >
        <PageImage thumbnails={thumbnails} file={file} pageIndex={pageIndex} size="large" className="aspect-[3/4]" />
        {showLogo || showText ? (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center" style={{ opacity }}>
            {options.layout === "tiled" ? (
              <div
                className="flex w-[200%] flex-wrap items-center justify-center gap-x-[8cqw] gap-y-[10cqw]"
                style={{ transform: `rotate(${-options.rotation}deg)` }}
              >
                {Array.from({ length: TILE_COUNT }, (_, index) => (
                  <span key={index}>{item}</span>
                ))}
              </div>
            ) : (
              <div style={{ transform: `rotate(${-options.rotation}deg)` }}>{item}</div>
            )}
          </div>
        ) : null}
      </div>
      <figcaption className="text-body-sm text-muted-foreground">Preview of page {pageIndex + 1}</figcaption>
    </figure>
  );
}
