import { useEffect } from "react";

/**
 * Sets document.title and the existing <meta name="description"> content while
 * the calling component is mounted, restoring the previous values on unmount.
 * Pass an undefined title to leave the page metadata untouched (e.g. while data loads).
 */
export function usePageMeta(title: string | undefined, description?: string) {
  useEffect(() => {
    if (typeof document === "undefined" || !title) return;

    const previousTitle = document.title;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const previousDescription = meta?.getAttribute("content") ?? null;

    document.title = title;
    if (meta && description) meta.setAttribute("content", description);

    return () => {
      document.title = previousTitle;
      if (meta && description && previousDescription !== null) {
        meta.setAttribute("content", previousDescription);
      }
    };
  }, [title, description]);
}
