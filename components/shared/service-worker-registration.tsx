"use client";

import { useEffect } from "react";

/**
 * Registers the offline and share-target service worker in production.
 * Skipped in development, where a cached page would hide code changes.
 */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Offline support is an enhancement; the site works the same without it.
    });
  }, []);
  return null;
}
