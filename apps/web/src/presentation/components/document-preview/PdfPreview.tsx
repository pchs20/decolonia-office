"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { PdfPages } from "@/presentation/components/document-preview/PdfPages";
import type { PreviewState } from "@/presentation/components/document-preview/preview-scheduler";
import type { RenderedPdf } from "@/presentation/components/document-preview/usePdfPreview";

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

interface PdfPreviewProps {
  preview: PreviewState<RenderedPdf> & { retry: () => void };
  onPageCount: (count: number) => void;
  pageCount: number | null;
}

function distance(touches: TouchList) {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.hypot(dx, dy);
}

/** Pages fitted to the available width, with pinch and button zoom for reading details. */
export function PdfPreview({ preview, onPageCount, pageCount }: PdfPreviewProps) {
  const { t } = useTranslation();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [availableWidth, setAvailableWidth] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [drawError, setDrawError] = useState(false);
  const pinch = useRef<{ startDistance: number; startZoom: number } | null>(null);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const observer = new ResizeObserver(entries => {
      setAvailableWidth(Math.floor(entries[0].contentRect.width));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => setDrawError(false), [preview.result]);

  const clampZoom = (value: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100));

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length === 2) {
        pinch.current = { startDistance: distance(event.touches), startZoom: zoom };
      }
    };
    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length === 2 && pinch.current) {
        event.preventDefault();
        setZoom(clampZoom(pinch.current.startZoom * (distance(event.touches) / pinch.current.startDistance)));
      }
    };
    const onTouchEnd = () => {
      pinch.current = null;
    };

    element.addEventListener("touchstart", onTouchStart, { passive: true });
    element.addEventListener("touchmove", onTouchMove, { passive: false });
    element.addEventListener("touchend", onTouchEnd);
    return () => {
      element.removeEventListener("touchstart", onTouchStart);
      element.removeEventListener("touchmove", onTouchMove);
      element.removeEventListener("touchend", onTouchEnd);
    };
  }, [zoom]);

  const handleError = useCallback(() => setDrawError(true), []);

  const hasResult = preview.result !== null;
  const showFailure = preview.status === "error" || drawError;
  const drawWidth = availableWidth > 0 ? Math.floor(availableWidth * zoom) : 0;
  const busy = preview.updating || preview.status === "loading";

  return (
    <div className="flex h-full min-h-0 flex-col rounded-lg border bg-gray-100" data-testid="pdf-preview">
      <div className="flex items-center justify-between gap-2 border-b bg-white px-3 py-2 text-sm rounded-t-lg">
        <div className="flex items-center gap-2">
          <span className="font-medium">{t("documentPreview.title")}</span>
          {pageCount ? (
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium" data-testid="pdf-page-count">
              {t("documentPreview.pages", { count: pageCount })}
            </span>
          ) : null}
          {busy && hasResult ? <span className="text-xs text-gray-500" role="status">{t("documentPreview.updating")}</span> : null}
        </div>
        <div className="flex items-center gap-1">
          <button type="button" aria-label={t("documentPreview.zoomOut")} disabled={zoom <= MIN_ZOOM} onClick={() => setZoom(clampZoom(zoom - 0.5))} className="h-8 w-8 rounded border bg-white disabled:opacity-40">−</button>
          <button type="button" aria-label={t("documentPreview.zoomReset")} disabled={zoom === 1} onClick={() => setZoom(1)} className="h-8 rounded border bg-white px-2 text-xs disabled:opacity-40">{Math.round(zoom * 100)}%</button>
          <button type="button" aria-label={t("documentPreview.zoomIn")} disabled={zoom >= MAX_ZOOM} onClick={() => setZoom(clampZoom(zoom + 0.5))} className="h-8 w-8 rounded border bg-white disabled:opacity-40">+</button>
        </div>
      </div>

      {showFailure ? (
        <div className="flex items-center justify-between gap-2 border-b bg-amber-50 px-3 py-2 text-sm text-amber-800" role="alert">
          <span>{hasResult ? t("documentPreview.error") : t("documentPreview.errorEmpty")}</span>
          <button type="button" onClick={preview.retry} className="rounded border border-amber-300 bg-white px-2 py-1 text-xs">{t("documentPreview.retry")}</button>
        </div>
      ) : null}

      <div ref={scrollRef} className="relative min-h-0 flex-1 overflow-auto p-3" style={{ touchAction: "pan-x pan-y" }}>
        {preview.status === "missing" && !hasResult ? (
          <p className="p-4 text-center text-sm text-gray-500">{t("documentPreview.missing")}</p>
        ) : null}
        {!hasResult && !showFailure && preview.status !== "missing" ? (
          <p className="p-4 text-center text-sm text-gray-500" role="status">{t("documentPreview.loading")}</p>
        ) : null}
        <div className={`transition-opacity ${busy && hasResult ? "opacity-60" : "opacity-100"}`} style={{ width: drawWidth || undefined, margin: zoom > 1 ? undefined : "0 auto" }}>
          <PdfPages bytes={preview.result?.bytes ?? null} width={drawWidth} onPageCount={onPageCount} onError={handleError} />
        </div>
      </div>
    </div>
  );
}
