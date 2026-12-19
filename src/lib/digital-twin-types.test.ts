import { describe, expect, it } from "vitest";
import { DigitalTwinRequestSchema } from "@/lib/digital-twin-schema";
import {
  MAX_ASSISTANT_MESSAGE_LENGTH,
  type ChatMessageInput,
  clampAssistantReply,
  trimConversationHistory,
} from "@/lib/digital-twin-types";

function createAlternatingHistory(length: number): ChatMessageInput[] {
  return Array.from({ length }, (_, index) => ({
    role: index % 2 === 0 ? "user" : "assistant",
    content: `Message ${index}`,
  }));
}

describe("trimConversationHistory", () => {
  it("keeps follow-ups valid after an oversized assistant reply", () => {
    const messages = trimConversationHistory([
      { role: "user", content: "Question" },
      {
        role: "assistant",
        content: "a".repeat(MAX_ASSISTANT_MESSAGE_LENGTH + 1),
      },
      { role: "user", content: "Follow-up" },
    ]);

    expect(messages).toHaveLength(3);
    expect(DigitalTwinRequestSchema.safeParse({ messages }).success).toBe(true);
  });

  it("starts with a user message once older turns are dropped", () => {
    const trimmed = trimConversationHistory(createAlternatingHistory(17));

    expect(trimmed[0]).toEqual({ role: "user", content: "Message 2" });
    expect(trimmed.at(-1)).toEqual({ role: "user", content: "Message 16" });
  });

  it("returns an empty list for empty history", () => {
    expect(trimConversationHistory([])).toEqual([]);
  });
});

describe("clampAssistantReply", () => {
  it("leaves replies at the limit untouched and shortens longer ones", () => {
    const atLimit = "a".repeat(MAX_ASSISTANT_MESSAGE_LENGTH);
    expect(clampAssistantReply(atLimit)).toBe(atLimit);

    const clamped = clampAssistantReply(`${atLimit}b`);
    expect(clamped).toHaveLength(MAX_ASSISTANT_MESSAGE_LENGTH);
    expect(clamped.endsWith("…")).toBe(true);
  });
});
