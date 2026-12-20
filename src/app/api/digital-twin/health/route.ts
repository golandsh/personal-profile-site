import { NextResponse } from "next/server";
import {
  getActiveLlmProvider,
  getGeminiEnv,
  getOpenRouterEnv,
} from "@/lib/env";
import { checkN8nHealth } from "@/lib/n8n";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface DigitalTwinHealthResponse {
  readonly available: boolean;
}

/** The env getters throw when their provider is not configured. */
function isConfigured(readEnv: () => unknown): boolean {
  try {
    readEnv();
    return true;
  } catch {
    return false;
  }
}

async function checkAvailability(): Promise<boolean> {
  const provider = getActiveLlmProvider();
  switch (provider) {
    case "gemini":
      return isConfigured(getGeminiEnv);
    case "openrouter":
      return isConfigured(getOpenRouterEnv);
    case "n8n":
      return checkN8nHealth();
    default: {
      const exhaustive: never = provider;
      throw new Error(`Unhandled LLM provider: ${String(exhaustive)}`);
    }
  }
}

export async function GET(): Promise<NextResponse<DigitalTwinHealthResponse>> {
  return NextResponse.json(
    { available: await checkAvailability() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
