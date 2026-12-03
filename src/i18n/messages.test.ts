import { describe, expect, it } from "vitest";
import { LANGUAGES, messages } from "./messages";

describe("messages", () => {
  const keys = Object.keys(messages.en).toSorted();
  it.each(LANGUAGES.map((l) => l.code))("%s has every key, none empty", (code) => {
    expect(Object.keys(messages[code]).toSorted()).toEqual(keys);
    for (const value of Object.values(messages[code])) expect(value.trim()).not.toBe("");
  });
});
