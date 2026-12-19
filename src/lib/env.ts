import "server-only";
import { z } from "zod";

const ApiKeySchema = z.string().trim().min(1);
const ModelNameSchema = z.string().trim().min(1);

const HttpUrlSchema = z
  .string()
  .trim()
  .url()
  .refine(
    (value) => value.startsWith("https://") || value.startsWith("http://"),
    { message: "URL must use http:// or https://" },
  );

const HttpsOrLocalUrlSchema = z
  .string()
  .trim()
  .url()
  .refine(
    (value) =>
      value.startsWith("https://") ||
      value.startsWith("http://localhost") ||
      value.startsWith("http://127.0.0.1"),
    { message: "Webhook URL must use https:// (or localhost in development)" },
  );

export const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";

export interface GeminiEnv {
  readonly apiKey: string;
  readonly model: string;
}

export interface OpenRouterEnv {
  readonly apiKey: string;
  readonly siteUrl: string;
}

export interface N8nEnv {
  readonly webhookUrl: string;
  readonly webhookSecret: string | null;
}

export type LlmProvider = "gemini" | "n8n" | "openrouter";

export class MissingEnvError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MissingEnvError";
  }
}

export function getActiveLlmProvider(): LlmProvider {
  const configured = process.env.LLM_PROVIDER?.trim().toLowerCase();
  if (configured === "gemini") {
    return "gemini";
  }
  if (configured === "n8n") {
    return "n8n";
  }
  if (configured === "openrouter") {
    return "openrouter";
  }
  if (process.env.CHAT_MODEL_API_KEY?.trim()) {
    return "gemini";
  }
  if (process.env.N8N_WEBHOOK_URL?.trim()) {
    return "n8n";
  }
  return "gemini";
}

export function getGeminiEnv(): GeminiEnv {
  const apiKeyResult = ApiKeySchema.safeParse(process.env.CHAT_MODEL_API_KEY);
  if (!apiKeyResult.success) {
    throw new MissingEnvError("CHAT_MODEL_API_KEY is not configured");
  }

  const rawModel = process.env.CHAT_MODEL_NAME?.trim();
  const modelResult = ModelNameSchema.safeParse(rawModel);

  return {
    apiKey: apiKeyResult.data,
    model: modelResult.success ? modelResult.data : DEFAULT_GEMINI_MODEL,
  };
}

export function getOpenRouterEnv(): OpenRouterEnv {
  const apiKeyResult = ApiKeySchema.safeParse(process.env.OPENROUTER_API_KEY);
  if (!apiKeyResult.success) {
    throw new MissingEnvError("OPENROUTER_API_KEY is not configured");
  }

  const rawSiteUrl = process.env.OPENROUTER_SITE_URL?.trim();
  if (!rawSiteUrl) {
    return {
      apiKey: apiKeyResult.data,
      siteUrl: "http://localhost:3000",
    };
  }

  const siteUrlResult = HttpUrlSchema.safeParse(rawSiteUrl);
  if (!siteUrlResult.success) {
    throw new MissingEnvError("OPENROUTER_SITE_URL is invalid");
  }

  return {
    apiKey: apiKeyResult.data,
    siteUrl: siteUrlResult.data,
  };
}

export function getN8nEnv(): N8nEnv {
  const webhookResult = HttpsOrLocalUrlSchema.safeParse(
    process.env.N8N_WEBHOOK_URL,
  );
  if (!webhookResult.success) {
    throw new MissingEnvError("N8N_WEBHOOK_URL is not configured or invalid");
  }

  const rawSecret = process.env.N8N_WEBHOOK_SECRET?.trim();
  return {
    webhookUrl: webhookResult.data,
    webhookSecret: rawSecret && rawSecret.length > 0 ? rawSecret : null,
  };
}

const DEFAULT_SITE_URL = "http://localhost:3000";

/**
 * Public origin for canonical and social-preview URLs. `SITE_URL` wins;
 * otherwise Vercel's production domain is used.
 */
export function getSiteUrl(): URL {
  const configured = process.env.SITE_URL?.trim();
  if (configured) {
    const result = HttpUrlSchema.safeParse(configured);
    if (!result.success) {
      throw new Error("SITE_URL is invalid");
    }
    return new URL(result.data);
  }

  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  return new URL(vercelHost ? `https://${vercelHost}` : DEFAULT_SITE_URL);
}
