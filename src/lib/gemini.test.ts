// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_GEMINI_MODEL } from "@/lib/env";
import {
  GeminiError,
  TRUNCATED_REPLY_NOTICE,
  type GeminiClient,
  type GeminiResponse,
  requestGeminiDigitalTwinReply,
} from "@/lib/gemini";
import type { ChatMessageInput } from "@/lib/digital-twin-types";

const HI: readonly ChatMessageInput[] = [{ role: "user", content: "Hi" }];
const QUOTA_MESSAGE =
  "You exceeded your current quota, please check your plan and billing details.";

/** Mirrors the SDK, which puts the JSON response body in `Error.message`. */
function createQuotaErrorBody(quotaId: string): string {
  return JSON.stringify({
    error: {
      code: 429,
      status: "RESOURCE_EXHAUSTED",
      message: QUOTA_MESSAGE,
      details: [
        {
          "@type": "type.googleapis.com/google.rpc.QuotaFailure",
          violations: [{ quotaId }],
        },
        {
          "@type": "type.googleapis.com/google.rpc.RetryInfo",
          retryDelay: "12s",
        },
      ],
    },
  });
}

function createRejectingClient(error: Error): GeminiClient {
  return {
    generateContent: vi
      .fn<GeminiClient["generateContent"]>()
      .mockRejectedValue(error),
  };
}

function createResolvingClient(response: GeminiResponse): GeminiClient {
  return {
    generateContent: vi
      .fn<GeminiClient["generateContent"]>()
      .mockResolvedValue(response),
  };
}

/** Never resolves; rejects only when the supplied signal aborts. */
function createHangingClient(): GeminiClient {
  return {
    generateContent: ({ config }) =>
      new Promise((_resolve, reject) => {
        config.abortSignal.addEventListener("abort", () => {
          reject(new Error("socket closed"));
        });
      }),
  };
}

describe("gemini client", () => {
  const originalKey = process.env.CHAT_MODEL_API_KEY;
  const originalModel = process.env.CHAT_MODEL_NAME;

  beforeEach(() => {
    process.env.CHAT_MODEL_API_KEY = "AIza-test-gemini-key";
    delete process.env.CHAT_MODEL_NAME;
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.CHAT_MODEL_API_KEY;
    } else {
      process.env.CHAT_MODEL_API_KEY = originalKey;
    }
    if (originalModel === undefined) {
      delete process.env.CHAT_MODEL_NAME;
    } else {
      process.env.CHAT_MODEL_NAME = originalModel;
    }
    vi.restoreAllMocks();
  });

  it("maps user/assistant roles to Gemini user/model contents and parses reply", async () => {
    const generateContent = vi
      .fn<GeminiClient["generateContent"]>()
      .mockResolvedValue({
        text: "  I built the Rule-Based Signature Assignment engine at WiseStamp.  ",
      });

    const result = await requestGeminiDigitalTwinReply(
      [
        { role: "user", content: "Tell me about WiseStamp" },
        { role: "assistant", content: "I worked there from 2021 to 2026." },
        { role: "user", content: "What rules did you build?" },
      ],
      { client: { generateContent } },
    );

    expect(result).toEqual({
      reply: "I built the Rule-Based Signature Assignment engine at WiseStamp.",
      model: DEFAULT_GEMINI_MODEL,
    });

    const callArg = generateContent.mock.calls[0]?.[0];
    expect(callArg?.model).toBe(DEFAULT_GEMINI_MODEL);
    expect(callArg?.contents).toEqual([
      { role: "user", parts: [{ text: "Tell me about WiseStamp" }] },
      { role: "model", parts: [{ text: "I worked there from 2021 to 2026." }] },
      { role: "user", parts: [{ text: "What rules did you build?" }] },
    ]);
    expect(callArg?.config.systemInstruction).toContain("Shlomi Goland");
  });

  it("throws typed GeminiError for missing key, empty reply, 429, upstream error, and timeout", async () => {
    delete process.env.CHAT_MODEL_API_KEY;
    await expect(
      requestGeminiDigitalTwinReply([{ role: "user", content: "Hi" }]),
    ).rejects.toMatchObject({ name: "GeminiError", code: "missing-api-key" });

    process.env.CHAT_MODEL_API_KEY = "AIza-test-gemini-key";

    const emptyClient: GeminiClient = {
      generateContent: vi.fn<GeminiClient["generateContent"]>().mockResolvedValue({
        text: "   ",
      }),
    };
    await expect(
      requestGeminiDigitalTwinReply([{ role: "user", content: "Hi" }], {
        client: emptyClient,
      }),
    ).rejects.toMatchObject({ code: "invalid-response" });

    const rateLimitError = Object.assign(new Error("Quota exceeded"), {
      status: 429,
    });
    const rateClient: GeminiClient = {
      generateContent: vi
        .fn<GeminiClient["generateContent"]>()
        .mockRejectedValue(rateLimitError),
    };
    await expect(
      requestGeminiDigitalTwinReply([{ role: "user", content: "Hi" }], {
        client: rateClient,
      }),
    ).rejects.toMatchObject({ code: "rate-limited" });

    const upstreamClient: GeminiClient = {
      generateContent: vi
        .fn<GeminiClient["generateContent"]>()
        .mockRejectedValue(new Error("INTERNAL_GEMINI_SECRET_TRACE")),
    };
    try {
      await requestGeminiDigitalTwinReply([{ role: "user", content: "Hi" }], {
        client: upstreamClient,
      });
      throw new Error("Expected GeminiError");
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(GeminiError);
      if (error instanceof GeminiError) {
        expect(error.code).toBe("upstream-error");
        expect(error.message).not.toContain("INTERNAL_GEMINI_SECRET_TRACE");
      }
    }

    const abortError = new Error("Aborted");
    abortError.name = "AbortError";
    const abortClient: GeminiClient = {
      generateContent: vi
        .fn<GeminiClient["generateContent"]>()
        .mockRejectedValue(abortError),
    };
    await expect(
      requestGeminiDigitalTwinReply([{ role: "user", content: "Hi" }], {
        client: abortClient,
      }),
    ).rejects.toMatchObject({ code: "timeout" });
  });

  it.each([
    {
      name: "per-minute quota with billing wording",
      status: 429,
      message: createQuotaErrorBody("GenerateRequestsPerMinutePerProjectPerModel-FreeTier"),
      code: "rate-limited",
    },
    {
      name: "generic quota wording without structured details",
      status: 429,
      message: QUOTA_MESSAGE,
      code: "rate-limited",
    },
    {
      name: "per-day quota",
      status: 429,
      message: createQuotaErrorBody("GenerateRequestsPerDayPerProjectPerModel-FreeTier"),
      code: "credits-exhausted",
    },
    {
      name: "depleted prepayment credits",
      status: 429,
      message: "Your prepayment credits are depleted.",
      code: "credits-exhausted",
    },
    {
      name: "HTTP 402",
      status: 402,
      message: "Payment Required",
      code: "credits-exhausted",
    },
    {
      name: "unrelated error that merely mentions credit",
      status: 500,
      message: "Failed to load credit-card formatter",
      code: "upstream-error",
    },
  ])("classifies $name as $code", async ({ status, message, code }) => {
    const client = createRejectingClient(
      Object.assign(new Error(message), { status }),
    );

    await expect(
      requestGeminiDigitalTwinReply(HI, { client }),
    ).rejects.toMatchObject({ code, upstreamStatus: status });
  });

  it("marks replies cut off by the token limit instead of presenting them as complete", async () => {
    const result = await requestGeminiDigitalTwinReply(HI, {
      client: createResolvingClient({
        text: "I led the",
        candidates: [{ finishReason: "MAX_TOKENS" }],
      }),
    });

    expect(result.reply).toBe(`I led the\n\n${TRUNCATED_REPLY_NOTICE}`);
  });

  it.each([
    { candidates: [{ finishReason: "SAFETY" }] },
    { promptFeedback: { blockReason: "PROHIBITED_CONTENT" } },
  ])("reports blocked content separately from empty replies: %j", async (response) => {
    await expect(
      requestGeminiDigitalTwinReply(HI, {
        client: createResolvingClient(response),
      }),
    ).rejects.toMatchObject({ code: "blocked" });
  });

  it("aborts the model call on client disconnect and on timeout, with distinct codes", async () => {
    const clientAbort = new AbortController();
    const pending = requestGeminiDigitalTwinReply(HI, {
      client: createHangingClient(),
      signal: clientAbort.signal,
    });
    clientAbort.abort();
    await expect(pending).rejects.toMatchObject({ code: "client-aborted" });

    await expect(
      requestGeminiDigitalTwinReply(HI, {
        client: createHangingClient(),
        timeoutMs: 5,
      }),
    ).rejects.toMatchObject({ code: "timeout" });
  });
});
