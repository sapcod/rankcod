import { describe, it, expect } from "vitest";
import {
  normalizeUsername,
  validateUsernameFormat,
  generateUniqueUsernameSuggestions,
} from "@/services/username";

describe("Unique Global Username System", () => {
  it("normalizes symbols, leading @, and uppercase cleanly", () => {
    expect(normalizeUsername("@Alex_Creator!!")).toBe("alex_creator");
    expect(normalizeUsername("  Nova Pulse AI  ")).toBe("nova-pulse-ai");
  });

  it("blocks too-short and reserved system usernames", () => {
    expect(validateUsernameFormat("ab").valid).toBe(false);
    expect(validateUsernameFormat("admin").valid).toBe(false);
    expect(validateUsernameFormat("dashboard").valid).toBe(false);
    expect(validateUsernameFormat("degepe").valid).toBe(false);
    expect(validateUsernameFormat("alex-creator").valid).toBe(true);
  });

  it("generates 3 guaranteed-unique non-reserved username suggestions", () => {
    const taken = new Set(["novapulse", "novapulse-hq", "novapulse-official"]);
    const suggestions = generateUniqueUsernameSuggestions("novapulse", taken, 3);
    expect(suggestions).toHaveLength(3);
    for (const s of suggestions) {
      expect(taken.has(s)).toBe(false);
      expect(validateUsernameFormat(s).valid).toBe(true);
    }
    expect(new Set(suggestions).size).toBe(3);
  });
});
