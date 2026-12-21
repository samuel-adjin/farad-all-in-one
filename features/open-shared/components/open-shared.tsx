"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, FileUp } from "lucide-react";
import { FileThumb } from "@/components/shared/file-thumb";
import { PrivacyNote } from "@/components/shared/privacy-note";
import { getTool, type Tool } from "@/config/tools";
import { formatBytes } from "@/lib/format";
import { setSharedFile } from "@/lib/shared-file-handoff";

// Must match the service worker (public/sw.js).
const SHARE_CACHE = "share-handoff";
const SHARE_KEY = "/__shared-file";

const PDF_TOOLS = ["merge", "split", "compress", "sign", "fill-sign", "edit", "rotate", "protect", "pdf-to-jpg", "pdf-info"];
const IMAGE_TOOLS = ["resize-image", "passport-photo", "jpg-to-pdf"];

type State = { status: "loading" } | { status: "empty" } | { status: "ready"; file: File };

type LaunchQueue = { setConsumer: (consumer: (params: { files: readonly { getFile: () => Promise<File> }[] }) => void) => void };

/** Reads, then deletes, the file the service worker received from the share sheet. */
async function takeFromShareCache(): Promise<File | null> {
  if (typeof caches === "undefined") return null;
  const cache = await caches.open(SHARE_CACHE);
  const response = await cache.match(SHARE_KEY);
  if (!response) return null;
  await cache.delete(SHARE_KEY);
  const name = decodeURIComponent(response.headers.get("x-file-name") ?? "shared-file");
  const blob = await response.blob();
  return new File([blob], name, { type: blob.type });
}

function toolsFor(file: File): Tool[] {
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  const isImage = file.type.startsWith("image/");
  // JPG to PDF only takes JPG and PNG.
  const ids = isPdf ? PDF_TOOLS : isImage ? IMAGE_TOOLS.filter((id) => id !== "jpg-to-pdf" || file.type !== "image/webp") : [];
  return ids.flatMap((id) => {
    const tool = getTool(id);
    return tool?.href ? [tool] : [];
  });
}

/** Lets someone pick which tool to open a shared or "Open with" file in. */
export function OpenShared() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    const show = (file: File | null) => {
      if (!cancelled) setState(file ? { status: "ready", file } : { status: "empty" });
    };
    // Installed desktop apps: "Open with Inkwell".
    const launchQueue = (window as unknown as { launchQueue?: LaunchQueue }).launchQueue;
    launchQueue?.setConsumer(async ({ files }) => {
      const [handle] = files;
      if (handle) show(await handle.getFile());
    });
    takeFromShareCache()
      .then((file) => {
        // Don't overwrite a file that arrived through the launch queue.
        if (file || !launchQueue) show(file);
        else if (!cancelled) setState((current) => (current.status === "loading" ? { status: "empty" } : current));
      })
      .catch(() => show(null));
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.status === "loading") {
    return (
      <p role="status" className="m-0 text-center text-body text-muted-foreground">
        Opening your file…
      </p>
    );
  }

  if (state.status === "empty") {
    return (
      <div className="grid justify-items-center gap-3 rounded-lg border border-border bg-card p-8 text-center">
        <FileUp className="size-8 text-muted-foreground" aria-hidden="true" strokeWidth={1.5} />
        <h2 className="m-0 text-h3 font-semibold">No file to open</h2>
        <p className="m-0 max-w-[440px] text-body text-muted-foreground">
          Share a PDF or photo to Inkwell from another app, or pick a tool and choose a file there.
        </p>
      </div>
    );
  }

  const { file } = state;
  const tools = toolsFor(file);
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
      <div className="flex items-center gap-3 border-b border-border p-4">
        <FileThumb label={file.type.startsWith("image/") ? "IMG" : "PDF"} />
        <div className="min-w-0">
          <h2 className="m-0 truncate text-label font-medium">{file.name}</h2>
          <p className="m-0 font-mono text-body-sm text-muted-foreground">{formatBytes(file.size)}</p>
        </div>
      </div>
      <div className="grid gap-4 p-4">
        {tools.length ? (
          <>
            <p className="m-0 text-body font-medium">What would you like to do?</p>
            <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
              {tools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <li key={tool.id}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 rounded-md border border-border bg-card p-3 text-left hover:border-input hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      onClick={() => {
                        if (!tool.href) return;
                        setSharedFile(file);
                        router.push(tool.href);
                      }}
                    >
                      <span className="grid size-8 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
                        <Icon className="size-4" aria-hidden="true" strokeWidth={1.75} />
                      </span>
                      <span>
                        <span className="block text-label font-medium">{tool.name}</span>
                        <span className="block text-body-sm text-muted-foreground">{tool.description}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p role="alert" className="m-0 flex items-start gap-2 rounded-md bg-destructive-subtle px-3 py-2 text-body-sm text-destructive">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" strokeWidth={1.75} />
            We can open PDFs and JPG, PNG or WebP images. This file isn’t one of those.
          </p>
        )}
        <PrivacyNote title="Stays on your device.">The file is only passed to the tool you choose.</PrivacyNote>
      </div>
    </div>
  );
}
