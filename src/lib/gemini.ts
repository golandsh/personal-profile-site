import "server-only";
import { GoogleGenAI, type Content } from "@google/genai";
import { z } from "zod";
import { buildDigitalTwinSystemPrompt } from "@/lib/digital-twin-prompt";
import type { ChatMessageInput } from "@/lib/digital-twin-schema";
import { MissingEnvError, getGeminiEnv } from "@/lib/env";
import {
  ProviderError,
  type ProviderErrorDetails,
} from "@/lib/provider-error";
import { ABORT_MESSAGES, createRequestDeadline } from "@/lib/request-deadline";

export const GEMINI_TIMEOUT_MS = 25_000;
/** Leaves headroom for models that count thinking tokens against the limit. */
export const GEMINI_MAX_OUTPUT_TOKENS = 2_048;
export const TRUNCATED_REPLY_NOTICE =
  "(This answer was cut short. Ask me to continue.)";
export const OUT_OF_CREDITS_STATIC_REPLY =
  "Shlomi either forgot to top up the funds or he is just cheap 😄";

export type GeminiErrorCode =
  | "missing-api-key"
  | "credits-exhausted"
  | "rate-limited"
  | "timeout"
  | "client-aborted"
  | "blocked"
  | "upstream-error"
  | "invalid-response";

export class GeminiError extends ProviderError<GeminiErrorCode> {
  constructor(
    code: GeminiErrorCode,
    message: string,
    details?: ProviderErrorDetails,
  ) {
    super("GeminiError", code, message, details);
  }
}

export interface GeminiReply {
  readonly reply: string;
  readonly model: string;
}

/** The subset of the SDK response this module relies on. */
export interface GeminiResponse {
  readonly text?: string;
  readonly candidates?: readonly { readonly finishReason?: string }[];
  readonly promptFeedback?: { readonly blockReason?: string };
}

export interface GeminiClient {
  generateContent: (params: {
    readonly model: string;
    readonly contents: Content[];
    readonly config: {
      readonly systemInstruction: string;
      readonly temperature: number;
      readonly maxOutputTokens: number;
      readonly abortSignal: AbortSignal;
    };
  }) => Promise<GeminiResponse>;
}

export interface RequestGeminiOptions {
  readonly client?: GeminiClient;
  readonly timeoutMs?: number;
  readonly signal?: AbortSignal;
}

function getHttpStatusFromError(error: unknown): number | null {
  if (typeof error === "object" && error !== null && "status" in error) {
    const status = error.status;
    if (typeof status === "number") {
      return status;
    }
  }
  return null;
}

const BLOCKED_FINISH_REASONS: ReadonlySet<string> = new Set([
  "SAFETY",
  "BLOCKLIST",
  "PROHIBITED_CONTENT",
  "SPII",
  "RECITATION",
]);

const CREDITS_EXHAUSTED_PATTERNS = [
  "insufficient_quota",
  "payment required",
  "out of funds",
  "out of credits",
  "spending cap",
  "credits are depleted",
] as const;

const GeminiErrorBodySchema = z.object({
  error: z.object({
    details: z.array(
      z.object({
        violations: z
          .array(z.object({ quotaId: z.string().optional() }))
          .optional(),
      }),
    ),
  }),
});

/** The SDK puts the JSON response body in `Error.message`. */
function getQuotaIds(message: string): readonly string[] {
  let body: unknown;
  try {
    body = JSON.parse(message);
  } catch {
    return [];
  }
  const parsed = GeminiErrorBodySchema.safeParse(body);
  if (!parsed.success) {
    return [];
  }
  return parsed.data.error.details.flatMap((detail) =>
    (detail.violations ?? []).flatMap(({ quotaId }) =>
      quotaId ? [quotaId] : [],
    ),
  );
}

/**
 * Gemini words short per-minute limits as "exceeded your current quota…
 * billing details" too, so that text alone is not proof of missing funds.
 */
function isCreditsExhaustedError(error: unknown): boolean {
  if (getHttpStatusFromError(error) === 402) {
    return true;
  }
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();
  return (
    getQuotaIds(error.message).some((quotaId) => quotaId.includes("PerDay")) ||
    CREDITS_EXHAUSTED_PATTERNS.some((pattern) => message.includes(pattern))
  );
}

function extractReply(response: GeminiResponse): string {
  const finishReason = response.candidates?.[0]?.finishReason;
  if (
    response.promptFeedback?.blockReason ||
    (finishReason && BLOCKED_FINISH_REASONS.has(finishReason))
  ) {
    throw new GeminiError(
      "blocked",
      "I can't answer that one. Please try a different question.",
    );
  }

  const text = response.text?.trim() ?? "";
  if (text.length === 0) {
    throw new GeminiError(
      "invalid-response",
      "The AI model returned an empty response. Please try rephrasing your question.",
    );
  }
  return finishReason === "MAX_TOKENS"
    ? `${text}\n\n${TRUNCATED_REPLY_NOTICE}`
    : text;
}

export async function requestGeminiDigitalTwinReply(
  messages: readonly ChatMessageInput[],
  options: RequestGeminiOptions = {},
): Promise<GeminiReply> {
  let env: { readonly apiKey: string; readonly model: string };
  try {
    env = getGeminiEnv();
  } catch (error: unknown) {
    if (error instanceof MissingEnvError) {
      throw new GeminiError(
        "missing-api-key",
        "Digital Twin service is not configured.",
      );
    }
    throw new GeminiError(
      "upstream-error",
      "Unable to initialize Digital Twin service.",
    );
  }

  const client: GeminiClient =
    options.client ??
    new GoogleGenAI({ vertexai: false, apiKey: env.apiKey }).models;

  const timeoutMs = options.timeoutMs ?? GEMINI_TIMEOUT_MS;
  const deadline = createRequestDeadline(timeoutMs, options.signal);

  const contents: Content[] = messages.map((message) => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: message.content }],
  }));

  try {
    const response = await client.generateContent({
      model: env.model,
      contents,
      config: {
        systemInstruction: buildDigitalTwinSystemPrompt(),
        temperature: 0.35,
        maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS,
        abortSignal: deadline.signal,
      },
    });

    return {
      reply: extractReply(response),
      model: env.model,
    };
  } catch (error: unknown) {
    if (error instanceof GeminiError) {
      throw error;
    }
    const abortKind = deadline.classifyAbort(error);
    if (abortKind) {
      throw new GeminiError(abortKind, ABORT_MESSAGES[abortKind], {
        cause: error,
      });
    }
    const status = getHttpStatusFromError(error);
    const details = { upstreamStatus: status ?? undefined, cause: error };
    if (isCreditsExhaustedError(error)) {
      throw new GeminiError(
        "credits-exhausted",
        OUT_OF_CREDITS_STATIC_REPLY,
        details,
      );
    }
    if (status === 429) {
      throw new GeminiError(
        "rate-limited",
        "The AI model is currently busy. Please wait a few seconds and try again.",
        details,
      );
    }
    throw new GeminiError(
      "upstream-error",
      "The Digital Twin model is temporarily unavailable. Please try again shortly.",
      details,
    );
  } finally {
    deadline.clear();
  }
}
