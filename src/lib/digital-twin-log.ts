import "server-only";
import type { LlmProvider } from "@/lib/env";
import { ProviderError } from "@/lib/provider-error";

export interface DigitalTwinFailure {
  readonly provider: LlmProvider;
  readonly error: unknown;
  readonly durationMs: number;
}

const MAX_STACK_FRAMES = 5;

function getErrorName(value: unknown): string | null {
  return value instanceof Error ? value.name : null;
}

/** Keeps only code locations: the first stack line repeats the error message. */
function getStackFrames(error: unknown): readonly string[] {
  if (!(error instanceof Error) || !error.stack) {
    return [];
  }
  return error.stack
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("at "))
    .slice(0, MAX_STACK_FRAMES);
}

/**
 * Writes one JSON line per failed chat request. Error messages are left out on
 * purpose because upstream text can echo visitor input or credentials.
 */
export function logDigitalTwinFailure({
  provider,
  error,
  durationMs,
}: DigitalTwinFailure): void {
  const diagnostics =
    error instanceof ProviderError
      ? {
          code: error.code,
          upstreamStatus: error.upstreamStatus,
          causeName: getErrorName(error.cause),
        }
      : {
          code: "unexpected",
          upstreamStatus: null,
          causeName: getErrorName(error),
          stack: getStackFrames(error),
        };

  console.error(
    JSON.stringify({
      event: "digital-twin-failure",
      provider,
      ...diagnostics,
      durationMs,
    }),
  );
}
