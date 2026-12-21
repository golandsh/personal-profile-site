import { NextResponse } from "next/server";
import {
  JSON_RPC_ERROR,
  MCP_SERVER_INFO,
  handleMcpRequest,
  jsonRpcError,
} from "@/lib/mcp-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_MCP_REQUEST_BODY_BYTES = 64 * 1024;

const MCP_CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id",
  "Cache-Control": "no-store",
} as const;

type ReadJsonResult =
  | { readonly ok: true; readonly value: unknown }
  | { readonly ok: false; readonly reason: "too-large" | "invalid-json" };

async function readBoundedJson(request: Request): Promise<ReadJsonResult> {
  const reader = request.body?.getReader();
  if (!reader) {
    return { ok: false, reason: "invalid-json" };
  }

  const decoder = new TextDecoder();
  let totalBytes = 0;
  let text = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      totalBytes += value.byteLength;
      if (totalBytes > MAX_MCP_REQUEST_BODY_BYTES) {
        await reader.cancel();
        return { ok: false, reason: "too-large" };
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  } catch {
    return { ok: false, reason: "invalid-json" };
  }

  try {
    const value: unknown = JSON.parse(text);
    return { ok: true, value };
  } catch {
    return { ok: false, reason: "invalid-json" };
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.includes("application/json")) {
    return NextResponse.json(
      jsonRpcError(
        null,
        JSON_RPC_ERROR.INVALID_REQUEST,
        "Content-Type must be application/json",
      ),
      { status: 415, headers: MCP_CORS_HEADERS },
    );
  }

  const bodyResult = await readBoundedJson(request);
  if (!bodyResult.ok) {
    const status = bodyResult.reason === "too-large" ? 413 : 400;
    const message =
      bodyResult.reason === "too-large"
        ? "Request body exceeds maximum allowed size"
        : "Malformed JSON body";
    return NextResponse.json(
      jsonRpcError(null, JSON_RPC_ERROR.PARSE_ERROR, message),
      { status, headers: MCP_CORS_HEADERS },
    );
  }

  const outcome = await handleMcpRequest(bodyResult.value);
  if (outcome.kind === "accepted") {
    return new NextResponse(null, {
      status: outcome.status,
      headers: MCP_CORS_HEADERS,
    });
  }

  return NextResponse.json(outcome.body, {
    status: outcome.status,
    headers: MCP_CORS_HEADERS,
  });
}

export function GET(): NextResponse {
  return NextResponse.json(
    {
      server: MCP_SERVER_INFO,
      transport: "streamable-http",
      message: "Send JSON-RPC 2.0 MCP requests via HTTP POST to this endpoint.",
      dataApi: "/api/profile",
    },
    {
      status: 405,
      headers: {
        ...MCP_CORS_HEADERS,
        Allow: "POST, OPTIONS",
      },
    },
  );
}

export function OPTIONS(): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: MCP_CORS_HEADERS,
  });
}
