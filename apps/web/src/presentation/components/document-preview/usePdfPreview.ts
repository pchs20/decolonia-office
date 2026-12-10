"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPreviewScheduler, PreviewState } from "@/presentation/components/document-preview/preview-scheduler";

export interface RenderedPdf {
  bytes: Uint8Array;
}

const INITIAL_STATE: PreviewState<RenderedPdf> = { status: "idle", result: null, updating: false, error: null };

async function fetchPreviewPdf(endpoint: string, body: string, signal: AbortSignal): Promise<RenderedPdf> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    signal
  });

  if (!response.ok) {
    let message = `Preview failed (${response.status})`;
    try {
      const payload = await response.json();
      if (typeof payload?.message === "string") message = payload.message;
    } catch {
      // keep the generic message
    }
    throw new Error(message);
  }

  return { bytes: new Uint8Array(await response.arrayBuffer()) };
}

/**
 * Keeps a rendered PDF in sync with an unsaved draft. `draft` is the JSON body for the preview endpoint,
 * or `null` when the form is not complete enough to render. Preview state never flows back into the form.
 */
export function usePdfPreview(endpoint: string, draft: object | null) {
  const [state, setState] = useState<PreviewState<RenderedPdf>>(INITIAL_STATE);
  const schedulerRef = useRef<ReturnType<typeof createPreviewScheduler<RenderedPdf>> | null>(null);

  useEffect(() => {
    const scheduler = createPreviewScheduler<RenderedPdf>({
      request: (key, signal) => fetchPreviewPdf(endpoint, key, signal),
      onChange: setState
    });
    schedulerRef.current = scheduler;
    return () => {
      scheduler.dispose();
      schedulerRef.current = null;
    };
  }, [endpoint]);

  const key = useMemo(() => (draft ? JSON.stringify(draft) : null), [draft]);

  useEffect(() => {
    schedulerRef.current?.schedule(key);
  }, [key, endpoint]);

  const retry = useCallback(() => schedulerRef.current?.retry(), []);

  return { ...state, retry };
}
