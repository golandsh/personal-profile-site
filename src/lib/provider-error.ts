import "server-only";

export interface ProviderErrorDetails {
  readonly upstreamStatus?: number;
  readonly cause?: unknown;
}

/**
 * Base for provider failures. `message` is shown to visitors, so it must stay
 * generic; diagnostics belong in `upstreamStatus` and `cause`.
 */
export class ProviderError<Code extends string = string> extends Error {
  readonly code: Code;
  readonly upstreamStatus: number | null;

  constructor(
    name: string,
    code: Code,
    message: string,
    details: ProviderErrorDetails = {},
  ) {
    super(message, { cause: details.cause });
    this.name = name;
    this.code = code;
    this.upstreamStatus = details.upstreamStatus ?? null;
  }
}
