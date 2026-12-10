import { createPreviewScheduler, PreviewState } from "@/presentation/components/document-preview/preview-scheduler";

function setup() {
  const requests: { key: string; signal: AbortSignal; resolve: (v: string) => void; reject: (e: Error) => void }[] = [];
  const states: PreviewState<string>[] = [];
  const scheduler = createPreviewScheduler<string>({
    delayMs: 500,
    request: (key, signal) =>
      new Promise<string>((resolve, reject) => {
        requests.push({ key, signal, resolve, reject });
      }),
    onChange: state => states.push(state)
  });
  return { scheduler, requests, states };
}

const flush = () => Promise.resolve().then(() => Promise.resolve());

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe("createPreviewScheduler", () => {
  it("sends one request after rapid changes settle", () => {
    const { scheduler, requests } = setup();

    scheduler.schedule("a");
    jest.advanceTimersByTime(200);
    scheduler.schedule("ab");
    jest.advanceTimersByTime(200);
    scheduler.schedule("abc");
    jest.advanceTimersByTime(499);
    expect(requests).toHaveLength(0);

    jest.advanceTimersByTime(1);
    expect(requests.map(r => r.key)).toEqual(["abc"]);
  });

  it("aborts the outdated request and ignores its late response", async () => {
    const { scheduler, requests } = setup();

    scheduler.schedule("one");
    jest.advanceTimersByTime(500);
    scheduler.schedule("two");
    jest.advanceTimersByTime(500);

    expect(requests[0].signal.aborted).toBe(true);
    requests[1].resolve("render two");
    await flush();
    requests[0].resolve("render one");
    await flush();

    expect(scheduler.getState()).toMatchObject({ status: "ready", result: "render two", updating: false });
  });

  it("keeps the previous render while a new one loads", async () => {
    const { scheduler, requests } = setup();
    scheduler.schedule("one");
    jest.advanceTimersByTime(500);
    requests[0].resolve("render one");
    await flush();

    scheduler.schedule("two");
    expect(scheduler.getState()).toMatchObject({ result: "render one", updating: true });
    jest.advanceTimersByTime(500);
    expect(scheduler.getState()).toMatchObject({ result: "render one", updating: true });

    requests[1].resolve("render two");
    await flush();
    expect(scheduler.getState()).toMatchObject({ result: "render two", updating: false });
  });

  it("keeps the last good render on error and recovers on the next change", async () => {
    const { scheduler, requests } = setup();
    scheduler.schedule("one");
    jest.advanceTimersByTime(500);
    requests[0].resolve("render one");
    await flush();

    scheduler.schedule("two");
    jest.advanceTimersByTime(500);
    requests[1].reject(new Error("boom"));
    await flush();
    expect(scheduler.getState()).toMatchObject({ status: "error", result: "render one", error: "boom" });

    scheduler.schedule("three");
    jest.advanceTimersByTime(500);
    requests[2].resolve("render three");
    await flush();
    expect(scheduler.getState()).toMatchObject({ status: "ready", result: "render three", error: null });
  });

  it("does not request again for an unchanged draft", async () => {
    const { scheduler, requests } = setup();
    scheduler.schedule("same");
    jest.advanceTimersByTime(500);
    requests[0].resolve("render");
    await flush();

    scheduler.schedule("same");
    jest.advanceTimersByTime(1000);

    expect(requests).toHaveLength(1);
    expect(scheduler.getState().updating).toBe(false);
  });

  it("reports missing data without requesting and cancels pending work", () => {
    const { scheduler, requests } = setup();
    scheduler.schedule("one");
    scheduler.schedule(null);
    jest.advanceTimersByTime(1000);

    expect(requests).toHaveLength(0);
    expect(scheduler.getState().status).toBe("missing");
  });

  it("retries the current draft after a failure", async () => {
    const { scheduler, requests } = setup();
    scheduler.schedule("one");
    jest.advanceTimersByTime(500);
    requests[0].reject(new Error("boom"));
    await flush();

    scheduler.retry();
    requests[1].resolve("render");
    await flush();

    expect(requests.map(r => r.key)).toEqual(["one", "one"]);
    expect(scheduler.getState()).toMatchObject({ status: "ready", result: "render" });
  });

  it("stops everything when disposed", () => {
    const { scheduler, requests } = setup();
    scheduler.schedule("one");
    scheduler.dispose();
    jest.advanceTimersByTime(1000);

    expect(requests).toHaveLength(0);
  });
});
