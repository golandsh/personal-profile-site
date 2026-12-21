import { afterEach, describe, expect, it, vi } from "vitest";
import { GET, OPTIONS, POST } from "@/app/api/mcp/route";
import {
  JSON_RPC_ERROR,
  MCP_TOOLS,
  PROFILE_RESOURCE_URI,
  fetchProfileFromApi,
  handleMcpRequest,
} from "@/lib/mcp-server";
import { buildProfileApiResponse } from "@/lib/profile-api";

const sampleProfile = buildProfileApiResponse();

function makePostRequest(
  body: string,
  contentType = "application/json",
): Request {
  return new Request("http://localhost:3000/api/mcp", {
    method: "POST",
    headers: { "Content-Type": contentType },
    body,
  });
}

describe("MCP server (handleMcpRequest)", () => {
  const originalSiteUrl = process.env.SITE_URL;
  const originalVercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalSiteUrl === undefined) {
      delete process.env.SITE_URL;
    } else {
      process.env.SITE_URL = originalSiteUrl;
    }
    if (originalVercelUrl === undefined) {
      delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    } else {
      process.env.VERCEL_PROJECT_PRODUCTION_URL = originalVercelUrl;
    }
  });

  it("negotiates protocol version on initialize", async () => {
    const outcome = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2024-11-05" },
    });

    expect(outcome.kind).toBe("response");
    if (outcome.kind === "response") {
      expect(outcome.status).toBe(200);
      expect(outcome.body).toMatchObject({
        jsonrpc: "2.0",
        id: 1,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {}, resources: {} },
          serverInfo: { name: "shlomi-goland-profile", version: "1.0.0" },
        },
      });
    }
  });

  it("falls back to latest supported protocol version when requested version is unknown", async () => {
    const outcome = await handleMcpRequest({
      jsonrpc: "2.0",
      id: "init-1",
      method: "initialize",
      params: { protocolVersion: "1999-01-01" },
    });

    expect(outcome.kind).toBe("response");
    if (outcome.kind === "response") {
      expect(outcome.body).toMatchObject({
        result: { protocolVersion: "2025-03-26" },
      });
    }
  });

  it("accepts notifications without id using HTTP 202", async () => {
    const outcome = await handleMcpRequest({
      jsonrpc: "2.0",
      method: "notifications/initialized",
    });
    expect(outcome).toEqual({ kind: "accepted", status: 202 });
  });

  it("responds to ping and lists all parameterless tools", async () => {
    const pingOutcome = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 2,
      method: "ping",
    });
    expect(pingOutcome).toEqual({
      kind: "response",
      status: 200,
      body: { jsonrpc: "2.0", id: 2, result: {} },
    });

    const listOutcome = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/list",
    });
    expect(listOutcome.kind).toBe("response");
    if (listOutcome.kind === "response") {
      expect(listOutcome.body).toEqual({
        jsonrpc: "2.0",
        id: 3,
        result: { tools: MCP_TOOLS },
      });
    }
  });

  it("calls each tool using the fetched /api/profile data", async () => {
    const fetchProfile = vi.fn().mockResolvedValue(sampleProfile);

    const cases = [
      {
        name: "get_profile_data",
        expectedKeys: ["profile", "contact", "career", "stack", "portfolio"],
      },
      {
        name: "get_career_details",
        expectedKeys: [
          "name",
          "title",
          "metrics",
          "pillars",
          "career",
          "education",
        ],
      },
      { name: "get_portfolio", expectedKeys: ["portfolio"] },
      { name: "get_tech_stack", expectedKeys: ["stack"] },
      { name: "get_contact_info", expectedKeys: ["contact"] },
    ] as const;

    for (const testCase of cases) {
      const outcome = await handleMcpRequest(
        {
          jsonrpc: "2.0",
          id: testCase.name,
          method: "tools/call",
          params: { name: testCase.name, arguments: {} },
        },
        fetchProfile,
      );

      expect(outcome.kind).toBe("response");
      if (outcome.kind === "response" && "result" in outcome.body) {
        const result = outcome.body.result as {
          content: readonly { type: string; text: string }[];
          structuredContent: Record<string, unknown>;
        };
        expect(result.content[0]?.type).toBe("text");
        expect(Object.keys(result.structuredContent).sort()).toEqual(
          [...testCase.expectedKeys].sort(),
        );
      } else {
        throw new Error(`Expected success result for ${testCase.name}`);
      }
    }

    expect(fetchProfile).toHaveBeenCalledTimes(cases.length);
  });

  it("rejects unexpected tool arguments and unknown tools", async () => {
    const fetchProfile = vi.fn().mockResolvedValue(sampleProfile);

    const extraArgsOutcome = await handleMcpRequest(
      {
        jsonrpc: "2.0",
        id: 10,
        method: "tools/call",
        params: { name: "get_contact_info", arguments: { extra: "nope" } },
      },
      fetchProfile,
    );
    expect(extraArgsOutcome).toEqual({
      kind: "response",
      status: 200,
      body: {
        jsonrpc: "2.0",
        id: 10,
        error: {
          code: JSON_RPC_ERROR.INVALID_PARAMS,
          message:
            "Invalid tool call parameters; these tools accept no arguments",
        },
      },
    });

    const unknownToolOutcome = await handleMcpRequest(
      {
        jsonrpc: "2.0",
        id: 11,
        method: "tools/call",
        params: { name: "nonexistent_tool" },
      },
      fetchProfile,
    );
    expect(unknownToolOutcome).toEqual({
      kind: "response",
      status: 200,
      body: {
        jsonrpc: "2.0",
        id: 11,
        error: {
          code: JSON_RPC_ERROR.INVALID_PARAMS,
          message: "Unknown tool: nonexistent_tool",
        },
      },
    });

    expect(fetchProfile).not.toHaveBeenCalled();
  });

  it("returns isError: true when upstream /api/profile fetch fails", async () => {
    const failingFetch = vi.fn().mockRejectedValue(new Error("network down"));

    const outcome = await handleMcpRequest(
      {
        jsonrpc: "2.0",
        id: 12,
        method: "tools/call",
        params: { name: "get_profile_data" },
      },
      failingFetch,
    );

    expect(outcome).toEqual({
      kind: "response",
      status: 200,
      body: {
        jsonrpc: "2.0",
        id: 12,
        result: {
          content: [
            {
              type: "text",
              text: "Failed to fetch profile data from /api/profile.",
            },
          ],
          isError: true,
        },
      },
    });
  });

  it("lists and reads the profile dossier resource", async () => {
    const fetchProfile = vi.fn().mockResolvedValue(sampleProfile);

    const listOutcome = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 20,
      method: "resources/list",
    });
    expect(listOutcome.kind).toBe("response");
    if (listOutcome.kind === "response" && "result" in listOutcome.body) {
      expect(listOutcome.body.result).toMatchObject({
        resources: [{ uri: PROFILE_RESOURCE_URI }],
      });
    }

    const readOutcome = await handleMcpRequest(
      {
        jsonrpc: "2.0",
        id: 21,
        method: "resources/read",
        params: { uri: PROFILE_RESOURCE_URI },
      },
      fetchProfile,
    );
    expect(readOutcome.kind).toBe("response");
    if (readOutcome.kind === "response" && "result" in readOutcome.body) {
      const result = readOutcome.body.result as {
        contents: readonly { uri: string; mimeType: string; text: string }[];
      };
      expect(result.contents[0]?.uri).toBe(PROFILE_RESOURCE_URI);
      expect(result.contents[0]?.mimeType).toBe("application/json");
      expect(JSON.parse(result.contents[0]?.text ?? "{}")).toEqual(sampleProfile);
    }

    const badUriOutcome = await handleMcpRequest(
      {
        jsonrpc: "2.0",
        id: 22,
        method: "resources/read",
        params: { uri: "profile://unknown" },
      },
      fetchProfile,
    );
    expect(badUriOutcome).toEqual({
      kind: "response",
      status: 200,
      body: {
        jsonrpc: "2.0",
        id: 22,
        error: {
          code: JSON_RPC_ERROR.INVALID_PARAMS,
          message: "Unknown resource URI: profile://unknown",
        },
      },
    });
  });

  it("returns method not found for unsupported JSON-RPC methods", async () => {
    const outcome = await handleMcpRequest({
      jsonrpc: "2.0",
      id: 30,
      method: "prompts/list",
    });
    expect(outcome).toEqual({
      kind: "response",
      status: 200,
      body: {
        jsonrpc: "2.0",
        id: 30,
        error: {
          code: JSON_RPC_ERROR.METHOD_NOT_FOUND,
          message: "Method not found: prompts/list",
        },
      },
    });
  });

  it("fetches from SITE_URL/api/profile and validates response schema", async () => {
    process.env.SITE_URL = "https://example.com";
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify(sampleProfile), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const result = await fetchProfileFromApi(mockFetch);
    expect(result).toEqual(sampleProfile);

    const calledUrl = mockFetch.mock.calls[0]?.[0];
    expect(calledUrl).toBeInstanceOf(URL);
    expect(String(calledUrl)).toBe("https://example.com/api/profile");
  });
});

describe("/api/mcp route handlers", () => {
  it("rejects non-JSON POST requests with 415", async () => {
    const response = await POST(makePostRequest("hello", "text/plain"));
    expect(response.status).toBe(415);
  });

  it("rejects malformed JSON with 400", async () => {
    const response = await POST(makePostRequest("{not-json"));
    expect(response.status).toBe(400);
  });

  it("rejects oversized request bodies with 413", async () => {
    const oversized = JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "ping",
      params: { pad: "x".repeat(70 * 1024) },
    });
    const response = await POST(makePostRequest(oversized));
    expect(response.status).toBe(413);
  });

  it("handles POST initialize and notifications/initialized", async () => {
    const initResponse = await POST(
      makePostRequest(
        JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" }),
      ),
    );
    expect(initResponse.status).toBe(200);
    expect(await initResponse.json()).toMatchObject({
      jsonrpc: "2.0",
      id: 1,
      result: { serverInfo: { name: "shlomi-goland-profile" } },
    });

    const notifyResponse = await POST(
      makePostRequest(
        JSON.stringify({
          jsonrpc: "2.0",
          method: "notifications/initialized",
        }),
      ),
    );
    expect(notifyResponse.status).toBe(202);
  });

  it("returns 405 discovery metadata on GET and 204 CORS headers on OPTIONS", async () => {
    const getResponse = GET();
    expect(getResponse.status).toBe(405);
    expect(getResponse.headers.get("allow")).toBe("POST, OPTIONS");
    expect(await getResponse.json()).toMatchObject({
      transport: "streamable-http",
      dataApi: "/api/profile",
    });

    const optionsResponse = OPTIONS();
    expect(optionsResponse.status).toBe(204);
    expect(optionsResponse.headers.get("access-control-allow-origin")).toBe("*");
  });
});
