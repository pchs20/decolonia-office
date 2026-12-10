export type PreviewStatus = "idle" | "missing" | "loading" | "ready" | "error";

export interface PreviewState<T> {
  status: PreviewStatus;
  /** Last successful render. Kept while a newer one loads or after a failure. */
  result: T | null;
  /** True while a request is waiting for the debounce or in flight and a result is already shown. */
  updating: boolean;
  error: string | null;
}

export interface PreviewSchedulerOptions<T> {
  request: (key: string, signal: AbortSignal) => Promise<T>;
  onChange: (state: PreviewState<T>) => void;
  delayMs?: number;
}

export const PREVIEW_DEBOUNCE_MS = 500;

/**
 * Decides when to render the preview. A draft is identified by its serialized `key`, or `null` when it
 * is not complete enough to render. Only the latest draft is ever shown: older requests are aborted and
 * their responses ignored, and the previous render is kept until a newer one arrives.
 */
export function createPreviewScheduler<T>({ request, onChange, delayMs = PREVIEW_DEBOUNCE_MS }: PreviewSchedulerOptions<T>) {
  let state: PreviewState<T> = { status: "idle", result: null, updating: false, error: null };
  let timer: ReturnType<typeof setTimeout> | null = null;
  let controller: AbortController | null = null;
  let sequence = 0;
  let renderedKey: string | null = null;
  let pendingKey: string | null = null;
  let latestKey: string | null = null;
  let disposed = false;

  function setState(next: Partial<PreviewState<T>>) {
    state = { ...state, ...next };
    onChange(state);
  }

  function cancelInFlight() {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    controller?.abort();
    controller = null;
    pendingKey = null;
  }

  async function run(key: string) {
    controller?.abort();
    const current = new AbortController();
    controller = current;
    const mine = ++sequence;
    pendingKey = key;
    setState({ status: state.result ? "ready" : "loading", updating: true, error: null });

    try {
      const result = await request(key, current.signal);
      if (disposed || mine !== sequence) return;
      renderedKey = key;
      pendingKey = null;
      setState({ status: "ready", result, updating: false, error: null });
    } catch (error) {
      if (disposed || mine !== sequence || current.signal.aborted) return;
      renderedKey = null;
      pendingKey = null;
      setState({
        status: "error",
        updating: false,
        error: error instanceof Error ? error.message : "Preview failed"
      });
    }
  }

  return {
    getState: () => state,

    /** Call whenever the draft changes. */
    schedule(key: string | null) {
      if (disposed) return;
      latestKey = key;
      if (key === null) {
        cancelInFlight();
        setState({ status: "missing", updating: false, error: null });
        return;
      }
      if (key === pendingKey) return;
      if (key === renderedKey && state.status === "ready") {
        cancelInFlight();
        setState({ updating: false });
        return;
      }

      if (timer) clearTimeout(timer);
      pendingKey = key;
      if (state.result) setState({ updating: true });
      timer = setTimeout(() => {
        timer = null;
        void run(key);
      }, delayMs);
    },

    /** Render the current draft again, e.g. from a retry button. */
    retry() {
      const key = latestKey;
      if (key !== null && !disposed) {
        renderedKey = null;
        pendingKey = null;
        void run(key);
      }
    },

    dispose() {
      disposed = true;
      cancelInFlight();
    }
  };
}
