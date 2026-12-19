import "server-only";
import { z } from "zod";
import { buildDigitalTwinSystemPrompt } from "@/lib/digital-twin-prompt";
import type { ChatMessageInput } from "@/lib/digital-twin-schema";
import { MissingEnvError, getN8nEnv } from "@/lib/env";
import {
  ProviderError,
  type ProviderErrorDetails,
} from "@/lib/provider-error";
import { ABORT_MESSAGES, createRequestDeadline } from "@/lib/request-deadline";

export const N8N_TIMEOUT_MS = 35_000;
export const N8N_HEALTH_TIMEOUT_MS = 3_500;
export const N8N_DEFAULT_MODEL_LABEL = "ollama-n8n";

export type N8nErrorCode =
  | "missing-config"
  | "auth-error"
  | "rate-limited"
  | "timeout"
  | "client-aborted"
  | "upstream-error"
  | "invalid-response";

export class N8nError extends ProviderError<N8nErrorCode> {
  constructor(
    code: N8nErrorCode,
    message: string,
    details?: ProviderErrorDetails,
  ) {
    super("N8nError", code, message, details);
  }
}

const N8nResponseSchema = z
  .object({
    reply: z.string().optional(),
    output: z.string().optional(),
    model: z.string().optional(),
  })
  .passthrough();

export function formatConversationPrompt(
  messages: readonly ChatMessageInput[],
): string {
  if (messages.length === 1) {
    return messages[0]?.content.trim() ?? "";
  }

  const history = messages.slice(0, -1);
  const latest = messages[messages.length - 1];

  const historyLines = history
    .map(
      (message) =>
        `${message.role === "user" ? "User" : "Assistant"}: ${message.content.trim()}`,
    )
    .join("\n");

  return [
    "Conversation History:",
    historyLines,
    "",
    "Current Question:",
    latest?.content.trim() ?? "",
  ].join("\n");
}

export interface N8nReply {
  readonly reply: string;
  readonly model: string;
}

export interface RequestN8nOptions {
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
  readonly signal?: AbortSignal;
}

export interface N8nHealthOptions {
  readonly fetchImpl?: typeof fetch;
  readonly timeoutMs?: number;
}

/**
 * Probes whether the configured n8n webhook is reachable without triggering
 * the AI workflow. A POST-only n8n webhook responds 404 JSON stating it is
 * not registered for GET requests; ngrok-offline or down hosts return 502/503/504
 * or HTML error pages.
 */
export async function checkN8nHealth(
  options: N8nHealthOptions = {},
): Promise<boolean> {
  let env: { readonly webhookUrl: string; readonly webhookSecret: string | null };
  try {
    env = getN8nEnv();
  } catch {
    return false;
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? N8N_HEALTH_TIMEOUT_MS;
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  const headers: Record<string, string> = {
    "ngrok-skip-browser-warning": "true",
  };
  if (env.webhookSecret) {
    headers["X-Webhook-Secret"] = env.webhookSecret;
  }

  try {
    const response = await fetchImpl(env.webhookUrl, {
      method: "GET",
      headers,
      signal: controller.signal,
      cache: "no-store",
    });

    if (
      response.status === 200 ||
      response.status === 401 ||
      response.status === 403
    ) {
      return true;
    }

    if (response.status === 404) {
      const bodyText = await response.text().catch(() => "");
      return bodyText.includes("not registered for GET requests");
    }

    return false;
  } catch {
    return false;
  } finally {
    clearTimeout(timeoutHandle);
  }
}

export async function requestN8nDigitalTwinReply(
  messages: readonly ChatMessageInput[],
  options: RequestN8nOptions = {},
): Promise<N8nReply> {
  let env: { readonly webhookUrl: string; readonly webhookSecret: string | null };
  try {
    env = getN8nEnv();
  } catch (error: unknown) {
    if (error instanceof MissingEnvError) {
      throw new N8nError(
        "missing-config",
        "Digital Twin webhook is not configured.",
      );
    }
    throw new N8nError(
      "upstream-error",
      "Unable to initialize Digital Twin webhook.",
    );
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? N8N_TIMEOUT_MS;
  const deadline = createRequestDeadline(timeoutMs, options.signal);

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "ngrok-skip-browser-warning": "true",
  };
  if (env.webhookSecret) {
    headers["X-Webhook-Secret"] = env.webhookSecret;
  }

  const body = JSON.stringify({
    systemPrompt: buildDigitalTwinSystemPrompt(),
    prompt: formatConversationPrompt(messages),
    messages: messages.map((message) => ({
      role: message.role,
      content: message.content,
    })),
  });

  try {
    const response = await fetchImpl(env.webhookUrl, {
      method: "POST",
      headers,
      body,
      signal: deadline.signal,
      cache: "no-store",
    });

    if (response.status === 401 || response.status === 403) {
      throw new N8nError(
        "auth-error",
        "Digital Twin webhook authorization failed. Check N8N_WEBHOOK_SECRET.",
        { upstreamStatus: response.status },
      );
    }

    if (response.status === 429) {
      throw new N8nError(
        "rate-limited",
        "The Digital Twin is busy right now. Please wait a few seconds and try again.",
        { upstreamStatus: response.status },
      );
    }

    if (!response.ok) {
      throw new N8nError(
        "upstream-error",
        "The Digital Twin workflow is temporarily unavailable. Please try again shortly.",
        { upstreamStatus: response.status },
      );
    }

    let rawJson: unknown;
    try {
      rawJson = await response.json();
    } catch (error: unknown) {
      if (deadline.signal.aborted) {
        throw error;
      }
      throw new N8nError(
        "invalid-response",
        "Received an unreadable response from the Digital Twin workflow.",
        { cause: error },
      );
    }

    const parsed = N8nResponseSchema.safeParse(rawJson);
    if (!parsed.success) {
      throw new N8nError(
        "invalid-response",
        "Received an unexpected response format from the Digital Twin workflow.",
      );
    }

    const replyText = (parsed.data.reply ?? parsed.data.output ?? "").trim();
    if (replyText.length === 0) {
      throw new N8nError(
        "invalid-response",
        "The Digital Twin workflow returned an empty response.",
      );
    }

    const modelName = parsed.data.model?.trim();
    return {
      reply: replyText,
      model:
        modelName && modelName.length > 0 ? modelName : N8N_DEFAULT_MODEL_LABEL,
    };
  } catch (error: unknown) {
    if (error instanceof N8nError) {
      throw error;
    }
    const abortKind = deadline.classifyAbort(error);
    if (abortKind) {
      throw new N8nError(abortKind, ABORT_MESSAGES[abortKind], {
        cause: error,
      });
    }
    throw new N8nError(
      "upstream-error",
      "Unable to reach the Digital Twin workflow right now.",
      { cause: error },
    );
  } finally {
    deadline.clear();
  }
}
