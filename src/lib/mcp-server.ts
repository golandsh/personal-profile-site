import "server-only";
import { z } from "zod";
import { getSiteUrl } from "@/lib/env";
import {
  ProfileApiResponseSchema,
  type ProfileApiResponse,
} from "@/lib/profile-api";

export const MCP_SERVER_INFO = {
  name: "shlomi-goland-profile",
  version: "1.0.0",
} as const;

export const SUPPORTED_MCP_PROTOCOL_VERSIONS = [
  "2025-03-26",
  "2024-11-05",
] as const;

const LATEST_MCP_PROTOCOL_VERSION = SUPPORTED_MCP_PROTOCOL_VERSIONS[0];

export const PROFILE_RESOURCE_URI = "profile://shlomi-goland/dossier";

const PROFILE_FETCH_TIMEOUT_MS = 5_000;

const JsonRpcIdSchema = z.union([z.string(), z.number().finite(), z.null()]);
export type JsonRpcId = z.infer<typeof JsonRpcIdSchema>;

const JsonRpcEnvelopeSchema = z.object({
  jsonrpc: z.literal("2.0"),
  id: JsonRpcIdSchema.optional(),
  method: z.string().min(1),
  params: z.unknown().optional(),
});

const InitializeParamsSchema = z
  .object({
    protocolVersion: z.string().min(1).optional(),
  })
  .passthrough();

const EmptyArgsSchema = z.object({}).strict();

const ToolsCallParamsSchema = z.object({
  name: z.string().min(1),
  arguments: EmptyArgsSchema.optional(),
});

const ResourcesReadParamsSchema = z.object({
  uri: z.string().min(1),
});

export type McpToolName =
  | "get_profile_data"
  | "get_career_details"
  | "get_portfolio"
  | "get_tech_stack"
  | "get_contact_info";

export interface McpToolDefinition {
  readonly name: McpToolName;
  readonly description: string;
  readonly inputSchema: {
    readonly type: "object";
    readonly properties: Record<string, never>;
    readonly additionalProperties: false;
  };
}

const EMPTY_OBJECT_INPUT_SCHEMA = {
  type: "object",
  properties: {},
  additionalProperties: false,
} as const;

export const MCP_TOOLS: readonly McpToolDefinition[] = [
  {
    name: "get_profile_data",
    description:
      "Fetches Shlomi Goland's complete profile dossier (bio, career details, tech stack, portfolio, education, and contact info) from GET /api/profile.",
    inputSchema: EMPTY_OBJECT_INPUT_SCHEMA,
  },
  {
    name: "get_career_details",
    description:
      "Fetches Shlomi Goland's career timeline, key metrics, architectural pillars, and education from GET /api/profile.",
    inputSchema: EMPTY_OBJECT_INPUT_SCHEMA,
  },
  {
    name: "get_portfolio",
    description:
      "Fetches Shlomi Goland's portfolio projects, impact summaries, architecture highlights, and stacks from GET /api/profile.",
    inputSchema: EMPTY_OBJECT_INPUT_SCHEMA,
  },
  {
    name: "get_tech_stack",
    description:
      "Fetches Shlomi Goland's technical capabilities and technology stack grouped by domain from GET /api/profile.",
    inputSchema: EMPTY_OBJECT_INPUT_SCHEMA,
  },
  {
    name: "get_contact_info",
    description:
      "Fetches Shlomi Goland's contact details (email, LinkedIn, GitHub, location, and availability status) from GET /api/profile.",
    inputSchema: EMPTY_OBJECT_INPUT_SCHEMA,
  },
];

export const MCP_RESOURCES = [
  {
    uri: PROFILE_RESOURCE_URI,
    name: "Shlomi Goland Profile Dossier",
    description:
      "Complete structured JSON profile sourced from GET /api/profile (career, stack, portfolio, and contact).",
    mimeType: "application/json",
  },
] as const;

export interface JsonRpcSuccessResponse {
  readonly jsonrpc: "2.0";
  readonly id: JsonRpcId;
  readonly result: unknown;
}

export interface JsonRpcErrorObject {
  readonly code: number;
  readonly message: string;
}

export interface JsonRpcErrorResponse {
  readonly jsonrpc: "2.0";
  readonly id: JsonRpcId;
  readonly error: JsonRpcErrorObject;
}

export type JsonRpcResponse = JsonRpcSuccessResponse | JsonRpcErrorResponse;

export type McpHandleOutcome =
  | { readonly kind: "response"; readonly status: number; readonly body: JsonRpcResponse }
  | { readonly kind: "accepted"; readonly status: 202 };

export const JSON_RPC_ERROR = {
  PARSE_ERROR: -32700,
  INVALID_REQUEST: -32600,
  METHOD_NOT_FOUND: -32601,
  INVALID_PARAMS: -32602,
  INTERNAL_ERROR: -32603,
} as const;

export function jsonRpcError(
  id: JsonRpcId,
  code: number,
  message: string,
): JsonRpcErrorResponse {
  return {
    jsonrpc: "2.0",
    id,
    error: { code, message },
  };
}

function jsonRpcSuccess(id: JsonRpcId, result: unknown): JsonRpcSuccessResponse {
  return {
    jsonrpc: "2.0",
    id,
    result,
  };
}

function isSupportedProtocolVersion(value: string): boolean {
  return SUPPORTED_MCP_PROTOCOL_VERSIONS.some((version) => version === value);
}

function isMcpToolName(name: string): name is McpToolName {
  return MCP_TOOLS.some((tool) => tool.name === name);
}

function selectToolPayload(
  toolName: McpToolName,
  data: ProfileApiResponse,
): Record<string, unknown> {
  switch (toolName) {
    case "get_profile_data":
      return {
        profile: data.profile,
        contact: data.contact,
        career: data.career,
        stack: data.stack,
        portfolio: data.portfolio,
      };
    case "get_career_details":
      return {
        name: data.profile.name,
        title: data.profile.title,
        metrics: data.profile.metrics,
        pillars: data.profile.pillars,
        career: data.career,
        education: data.profile.education,
      };
    case "get_portfolio":
      return {
        portfolio: data.portfolio,
      };
    case "get_tech_stack":
      return {
        stack: data.stack,
      };
    case "get_contact_info":
      return {
        contact: data.contact,
      };
    default: {
      const exhaustive: never = toolName;
      throw new Error(`Unhandled MCP tool: ${String(exhaustive)}`);
    }
  }
}

export type ProfileApiFetcher = () => Promise<ProfileApiResponse>;

/**
 * Fetches and runtime-validates the profile payload from the public `GET /api/profile` endpoint.
 * Always resolves the target origin via `getSiteUrl()` to prevent Host-header SSRF.
 */
export async function fetchProfileFromApi(
  fetchImpl: typeof fetch = fetch,
): Promise<ProfileApiResponse> {
  const apiUrl = new URL("/api/profile", getSiteUrl());
  const response = await fetchImpl(apiUrl, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(PROFILE_FETCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Profile API responded with status ${response.status}`);
  }

  const rawBody: unknown = await response.json();
  return ProfileApiResponseSchema.parse(rawBody);
}

export async function handleMcpRequest(
  rawMessage: unknown,
  fetchProfile: ProfileApiFetcher = fetchProfileFromApi,
): Promise<McpHandleOutcome> {
  const parsedEnvelope = JsonRpcEnvelopeSchema.safeParse(rawMessage);
  if (!parsedEnvelope.success) {
    return {
      kind: "response",
      status: 400,
      body: jsonRpcError(
        null,
        JSON_RPC_ERROR.INVALID_REQUEST,
        "Invalid JSON-RPC 2.0 request",
      ),
    };
  }

  const { id, method, params } = parsedEnvelope.data;

  // JSON-RPC notifications omit `id` and expect no response body.
  if (id === undefined) {
    return { kind: "accepted", status: 202 };
  }

  switch (method) {
    case "initialize": {
      const parsedParams = InitializeParamsSchema.safeParse(params ?? {});
      const requestedVersion = parsedParams.success
        ? parsedParams.data.protocolVersion
        : undefined;
      const protocolVersion =
        requestedVersion && isSupportedProtocolVersion(requestedVersion)
          ? requestedVersion
          : LATEST_MCP_PROTOCOL_VERSION;

      return {
        kind: "response",
        status: 200,
        body: jsonRpcSuccess(id, {
          protocolVersion,
          capabilities: {
            tools: {},
            resources: {},
          },
          serverInfo: MCP_SERVER_INFO,
        }),
      };
    }

    case "ping": {
      return {
        kind: "response",
        status: 200,
        body: jsonRpcSuccess(id, {}),
      };
    }

    case "tools/list": {
      return {
        kind: "response",
        status: 200,
        body: jsonRpcSuccess(id, { tools: MCP_TOOLS }),
      };
    }

    case "tools/call": {
      const parsedParams = ToolsCallParamsSchema.safeParse(params);
      if (!parsedParams.success) {
        return {
          kind: "response",
          status: 200,
          body: jsonRpcError(
            id,
            JSON_RPC_ERROR.INVALID_PARAMS,
            "Invalid tool call parameters; these tools accept no arguments",
          ),
        };
      }

      if (!isMcpToolName(parsedParams.data.name)) {
        return {
          kind: "response",
          status: 200,
          body: jsonRpcError(
            id,
            JSON_RPC_ERROR.INVALID_PARAMS,
            `Unknown tool: ${parsedParams.data.name}`,
          ),
        };
      }

      try {
        const profileData = await fetchProfile();
        const payload = selectToolPayload(parsedParams.data.name, profileData);
        return {
          kind: "response",
          status: 200,
          body: jsonRpcSuccess(id, {
            content: [
              {
                type: "text",
                text: JSON.stringify(payload, null, 2),
              },
            ],
            structuredContent: payload,
          }),
        };
      } catch {
        return {
          kind: "response",
          status: 200,
          body: jsonRpcSuccess(id, {
            content: [
              {
                type: "text",
                text: "Failed to fetch profile data from /api/profile.",
              },
            ],
            isError: true,
          }),
        };
      }
    }

    case "resources/list": {
      return {
        kind: "response",
        status: 200,
        body: jsonRpcSuccess(id, { resources: MCP_RESOURCES }),
      };
    }

    case "resources/read": {
      const parsedParams = ResourcesReadParamsSchema.safeParse(params);
      if (!parsedParams.success) {
        return {
          kind: "response",
          status: 200,
          body: jsonRpcError(
            id,
            JSON_RPC_ERROR.INVALID_PARAMS,
            "Invalid resource read parameters",
          ),
        };
      }

      if (parsedParams.data.uri !== PROFILE_RESOURCE_URI) {
        return {
          kind: "response",
          status: 200,
          body: jsonRpcError(
            id,
            JSON_RPC_ERROR.INVALID_PARAMS,
            `Unknown resource URI: ${parsedParams.data.uri}`,
          ),
        };
      }

      try {
        const profileData = await fetchProfile();
        return {
          kind: "response",
          status: 200,
          body: jsonRpcSuccess(id, {
            contents: [
              {
                uri: PROFILE_RESOURCE_URI,
                mimeType: "application/json",
                text: JSON.stringify(profileData, null, 2),
              },
            ],
          }),
        };
      } catch {
        return {
          kind: "response",
          status: 200,
          body: jsonRpcError(
            id,
            JSON_RPC_ERROR.INTERNAL_ERROR,
            "Failed to fetch profile data from /api/profile",
          ),
        };
      }
    }

    default: {
      return {
        kind: "response",
        status: 200,
        body: jsonRpcError(
          id,
          JSON_RPC_ERROR.METHOD_NOT_FOUND,
          `Method not found: ${method}`,
        ),
      };
    }
  }
}
