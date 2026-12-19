import { NextResponse } from "next/server";
import {
  digitalTwinConcurrencyLimiter,
  digitalTwinGlobalLimiter,
  digitalTwinRateLimiter,
} from "@/lib/digital-twin-rate-limit";
import { logDigitalTwinFailure } from "@/lib/digital-twin-log";
import {
  DigitalTwinRequestSchema,
  MAX_REQUEST_BODY_BYTES,
  type DigitalTwinError,
  type DigitalTwinSuccess,
} from "@/lib/digital-twin-schema";
import { clampAssistantReply } from "@/lib/digital-twin-types";
import { getActiveLlmProvider } from "@/lib/env";
import {
  GeminiError,
  OUT_OF_CREDITS_STATIC_REPLY,
  requestGeminiDigitalTwinReply,
} from "@/lib/gemini";
import { N8nError, requestN8nDigitalTwinReply } from "@/lib/n8n";
import { OpenRouterError, requestDigitalTwinReply } from "@/lib/openrouter";
import { ProviderError } from "@/lib/provider-error";
import { extractClientKey } from "@/lib/rate-limit";
import { ABORT_MESSAGES } from "@/lib/request-deadline";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 45;

/** Non-standard but widely used status for "client closed request". */
const CLIENT_CLOSED_REQUEST = 499;

function jsonError(
  error: string,
  status: number,
  extraHeaders?: Readonly<Record<string, string>>,
): NextResponse<DigitalTwinError> {
  return NextResponse.json(
    { error },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        ...extraHeaders,
      },
    },
  );
}

function mapGeminiError(
  error: GeminiError,
): NextResponse<DigitalTwinSuccess | DigitalTwinError> {
  switch (error.code) {
    case "missing-api-key":
      return jsonError(
        "Digital Twin is temporarily unavailable due to server configuration.",
        503,
      );
    case "credits-exhausted":
      return NextResponse.json(
        {
          reply: OUT_OF_CREDITS_STATIC_REPLY,
          model: "fallback",
        },
        {
          status: 200,
          headers: {
            "Cache-Control": "no-store",
          },
        },
      );
    case "rate-limited":
      return jsonError(error.message, 429, { "Retry-After": "10" });
    case "blocked":
      return jsonError(error.message, 422);
    case "client-aborted":
      return jsonError(error.message, CLIENT_CLOSED_REQUEST);
    case "timeout":
      return jsonError(error.message, 504);
    case "invalid-response":
    case "upstream-error":
      return jsonError(error.message, 502);
    default: {
      const exhaustive: never = error.code;
      return jsonError(`Unexpected error: ${String(exhaustive)}`, 502);
    }
  }
}

function mapOpenRouterError(
  error: OpenRouterError,
): NextResponse<DigitalTwinError> {
  switch (error.code) {
    case "missing-api-key":
      return jsonError(
        "Digital Twin is temporarily unavailable due to server configuration.",
        503,
      );
    case "rate-limited":
      return jsonError(error.message, 429, { "Retry-After": "10" });
    case "client-aborted":
      return jsonError(error.message, CLIENT_CLOSED_REQUEST);
    case "timeout":
      return jsonError(error.message, 504);
    case "invalid-response":
    case "upstream-error":
      return jsonError(error.message, 502);
    default: {
      const exhaustive: never = error.code;
      return jsonError(`Unexpected error: ${String(exhaustive)}`, 502);
    }
  }
}

function mapN8nError(error: N8nError): NextResponse<DigitalTwinError> {
  switch (error.code) {
    case "missing-config":
    case "auth-error":
      return jsonError(error.message, 503);
    case "rate-limited":
      return jsonError(error.message, 429, { "Retry-After": "5" });
    case "client-aborted":
      return jsonError(error.message, CLIENT_CLOSED_REQUEST);
    case "timeout":
      return jsonError(error.message, 504);
    case "invalid-response":
    case "upstream-error":
      return jsonError(error.message, 502);
    default: {
      const exhaustive: never = error.code;
      return jsonError(`Unexpected error: ${String(exhaustive)}`, 502);
    }
  }
}

type ReadBodyResult =
  | { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly reason: "too-large" | "unreadable" };

async function readBoundedRequestText(
  request: Request,
  maxBytes: number,
): Promise<ReadBodyResult> {
  if (!request.body) {
    return { ok: true, text: "" };
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let totalBytes = 0;
  let text = "";

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        return { ok: false, reason: "too-large" };
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return { ok: true, text };
  } catch {
    return { ok: false, reason: "unreadable" };
  }
}

export async function POST(
  request: Request,
): Promise<NextResponse<DigitalTwinSuccess | DigitalTwinError>> {
  const secFetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
  if (secFetchSite === "cross-site") {
    return jsonError("Cross-site requests are not permitted.", 403);
  }

  const clientKey = extractClientKey(request.headers);
  const ipLimit = digitalTwinRateLimiter.check(clientKey);
  if (!ipLimit.allowed) {
    return jsonError(
      "Too many messages sent. Please wait a moment before asking again.",
      429,
      { "Retry-After": String(ipLimit.retryAfterSeconds) },
    );
  }

  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  const mediaType = contentType.split(";")[0]?.trim() ?? "";
  if (mediaType !== "application/json") {
    return jsonError("Content-Type must be application/json.", 415);
  }

  const declaredLength = request.headers.get("content-length");
  if (declaredLength !== null) {
    const parsedLength = Number(declaredLength);
    if (
      Number.isFinite(parsedLength) &&
      parsedLength > MAX_REQUEST_BODY_BYTES
    ) {
      return jsonError("Request payload is too large.", 413);
    }
  }

  const bodyResult = await readBoundedRequestText(
    request,
    MAX_REQUEST_BODY_BYTES,
  );
  if (!bodyResult.ok) {
    return bodyResult.reason === "too-large"
      ? jsonError("Request payload is too large.", 413)
      : jsonError("Unable to read request body.", 400);
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(bodyResult.text);
  } catch {
    return jsonError("Invalid JSON request body.", 400);
  }

  const validated = DigitalTwinRequestSchema.safeParse(parsedJson);
  if (!validated.success) {
    return jsonError(
      "Please enter a valid question (up to 1,000 characters).",
      400,
    );
  }

  if (request.signal.aborted) {
    return jsonError(ABORT_MESSAGES["client-aborted"], CLIENT_CLOSED_REQUEST);
  }

  // Counted only for valid requests, so junk traffic cannot use up the shared quota.
  const globalLimit = digitalTwinGlobalLimiter.check("global");
  if (!globalLimit.allowed) {
    return jsonError(
      "Digital Twin is experiencing high demand. Please retry shortly.",
      429,
      { "Retry-After": String(globalLimit.retryAfterSeconds) },
    );
  }

  const releaseConcurrencySlot = digitalTwinConcurrencyLimiter.tryAcquire();
  if (!releaseConcurrencySlot) {
    return jsonError(
      "Digital Twin is currently handling other requests. Please retry in a few seconds.",
      429,
      { "Retry-After": "5" },
    );
  }

  const provider = getActiveLlmProvider();
  const providerOptions = { signal: request.signal };
  const startedAt = Date.now();

  try {
    let result: { readonly reply: string; readonly model: string };
    switch (provider) {
      case "gemini":
        result = await requestGeminiDigitalTwinReply(
          validated.data.messages,
          providerOptions,
        );
        break;
      case "n8n":
        result = await requestN8nDigitalTwinReply(
          validated.data.messages,
          providerOptions,
        );
        break;
      case "openrouter":
        result = await requestDigitalTwinReply(
          validated.data.messages,
          providerOptions,
        );
        break;
      default: {
        const exhaustive: never = provider;
        throw new Error(`Unhandled LLM provider: ${String(exhaustive)}`);
      }
    }

    return NextResponse.json(
      {
        reply: clampAssistantReply(result.reply),
        model: result.model,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error: unknown) {
    if (!(error instanceof ProviderError && error.code === "client-aborted")) {
      logDigitalTwinFailure({
        provider,
        error,
        durationMs: Date.now() - startedAt,
      });
    }
    if (error instanceof GeminiError) {
      return mapGeminiError(error);
    }
    if (error instanceof N8nError) {
      return mapN8nError(error);
    }
    if (error instanceof OpenRouterError) {
      return mapOpenRouterError(error);
    }
    return jsonError(
      "Unable to complete your request right now. Please try again.",
      502,
    );
  } finally {
    releaseConcurrencySlot();
  }
}
