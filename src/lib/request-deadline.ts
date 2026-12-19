import "server-only";

export type AbortKind = "timeout" | "client-aborted";

export const ABORT_MESSAGES: Readonly<Record<AbortKind, string>> = {
  timeout: "The Digital Twin took too long to respond. Please try again.",
  "client-aborted": "The request was cancelled.",
};

export interface RequestDeadline {
  readonly signal: AbortSignal;
  /** Returns why the call was aborted, or null when it failed for another reason. */
  readonly classifyAbort: (error: unknown) => AbortKind | null;
  readonly clear: () => void;
}

/** Combines a timeout with an optional client-disconnect signal. */
export function createRequestDeadline(
  timeoutMs: number,
  clientSignal?: AbortSignal,
): RequestDeadline {
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  return {
    signal: clientSignal
      ? AbortSignal.any([controller.signal, clientSignal])
      : controller.signal,
    classifyAbort: (error) => {
      if (clientSignal?.aborted) {
        return "client-aborted";
      }
      const timedOut =
        controller.signal.aborted ||
        (error instanceof Error && error.name === "AbortError");
      return timedOut ? "timeout" : null;
    },
    clear: () => {
      clearTimeout(timeoutHandle);
    },
  };
}
