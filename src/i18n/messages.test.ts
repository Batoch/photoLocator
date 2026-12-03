import { describe, expect, it } from "vitest";
import { LANGUAGES, messages, type MessageKey } from "./messages";

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).toSorted();

/** key → placeholders used, for one language. */
const placeholderMap = (code: keyof typeof messages) =>
  Object.fromEntries(Object.keys(messages.en).map((k) => [k, placeholders(messages[code][k as MessageKey])]));

describe("messages", () => {
  const keys = Object.keys(messages.en).toSorted();
  it.each(LANGUAGES.map((l) => l.code))("%s has every key, none empty", (code) => {
    expect(Object.keys(messages[code]).toSorted()).toEqual(keys);
    for (const value of Object.values(messages[code])) expect(value.trim()).not.toBe("");
  });

  it.each(LANGUAGES.map((l) => l.code))("%s uses the same placeholders as en", (code) => {
    expect(placeholderMap(code)).toEqual(placeholderMap("en"));
  });
});
