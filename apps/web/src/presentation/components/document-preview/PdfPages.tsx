"use client";

import { useEffect, useRef } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";

type PdfJs = typeof import("pdfjs-dist");

let pdfjsPromise: Promise<PdfJs> | null = null;

/** pdf.js touches browser-only globals, so it is loaded on demand and never on the server. */
function loadPdfJs(): Promise<PdfJs> {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist/legacy/build/pdf.mjs").then(pdfjs => {
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
      return pdfjs as unknown as PdfJs;
    });
  }
  return pdfjsPromise;
}

/** Browsers cap canvas size (iOS Safari in particular), so very large renders are scaled down. */
const MAX_CANVAS_PIXELS = 12_000_000;

interface PdfPagesProps {
  bytes: Uint8Array | null;
  /** Width in CSS pixels the pages are drawn at. 0 means hidden: the page count is reported but nothing is drawn. */
  width: number;
  onPageCount: (count: number) => void;
  onError: () => void;
}

/**
 * Draws every page of a PDF into canvases. A new render is built off screen and swapped in when all pages
 * are ready, so the previous render stays visible and the area never flashes blank.
 */
export function PdfPages({ bytes, width, onPageCount, onError }: PdfPagesProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const documentRef = useRef<{ bytes: Uint8Array; doc: PDFDocumentProxy } | null>(null);
  const tokenRef = useRef(0);
  const callbacks = useRef({ onPageCount, onError });
  callbacks.current = { onPageCount, onError };

  useEffect(() => {
    const container = containerRef.current;
    if (!bytes || !container) return;

    const token = ++tokenRef.current;
    const stale = () => token !== tokenRef.current;

    (async () => {
      try {
        const pdfjs = await loadPdfJs();
        if (stale()) return;

        let entry = documentRef.current;
        if (!entry || entry.bytes !== bytes) {
          // pdf.js takes ownership of the buffer it is given, so it gets a copy.
          const doc = await pdfjs.getDocument({ data: bytes.slice() }).promise;
          if (stale()) {
            void doc.destroy();
            return;
          }
          void documentRef.current?.doc.destroy();
          entry = { bytes, doc };
          documentRef.current = entry;
          callbacks.current.onPageCount(doc.numPages);
        }

        // Hidden (width 0) previews still load the document so the page count is known, but draw nothing.
        if (width <= 0) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 3);
        const canvases: HTMLCanvasElement[] = [];
        for (let pageNumber = 1; pageNumber <= entry.doc.numPages; pageNumber++) {
          const page = await entry.doc.getPage(pageNumber);
          if (stale()) return;

          const base = page.getViewport({ scale: 1 });
          const cssScale = width / base.width;
          let pixelScale = cssScale * dpr;
          const pixels = base.width * base.height * pixelScale * pixelScale;
          if (pixels > MAX_CANVAS_PIXELS) pixelScale *= Math.sqrt(MAX_CANVAS_PIXELS / pixels);

          const viewport = page.getViewport({ scale: pixelScale });
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);
          canvas.style.width = `${width}px`;
          canvas.style.height = `${(base.height * cssScale).toFixed(2)}px`;
          canvas.className = "block bg-white shadow-md";
          canvas.setAttribute("data-pdf-page", String(pageNumber));
          const context = canvas.getContext("2d");
          if (!context) throw new Error("Canvas is not available");
          await page.render({ canvasContext: context, viewport }).promise;
          if (stale()) return;
          canvases.push(canvas);
        }

        container.replaceChildren(...canvases);
      } catch (error) {
        if (!stale()) {
          console.error("PDF preview could not be drawn", error);
          callbacks.current.onError();
        }
      }
    })();

    return () => {
      // Superseded renders are discarded by the token check above.
    };
  }, [bytes, width]);

  useEffect(() => {
    return () => {
      tokenRef.current++;
      void documentRef.current?.doc.destroy();
      documentRef.current = null;
    };
  }, []);

  return <div ref={containerRef} className="flex flex-col items-center gap-4" />;
}
