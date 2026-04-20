import { describe, it, expect } from "vitest";
import {
  SLASH_COMMANDS,
  parseSlashInput,
  filterSlashCommands,
} from "./slash-commands";

describe("SLASH_COMMANDS", () => {
  it("exposes 6 commands", () => {
    expect(SLASH_COMMANDS).toHaveLength(6);
    expect(SLASH_COMMANDS.map((c) => c.cmd)).toEqual([
      "/new", "/edit", "/dup", "/duplicate", "/clear", "/help",
    ]);
  });
});

describe("parseSlashInput", () => {
  it("returns null for non-slash input", () => {
    expect(parseSlashInput("hello")).toBeNull();
  });

  it("returns null for slash not at position 0", () => {
    expect(parseSlashInput(" /new")).toBeNull();
  });

  it("returns command only (no arg)", () => {
    expect(parseSlashInput("/new")).toEqual({ cmd: "/new", arg: "" });
  });

  it("returns command + arg", () => {
    expect(parseSlashInput("/dup camp_123")).toEqual({
      cmd: "/dup", arg: "camp_123",
    });
  });

  it("trims arg whitespace", () => {
    expect(parseSlashInput("/dup   camp_123  ")).toEqual({
      cmd: "/dup", arg: "camp_123",
    });
  });
});

describe("filterSlashCommands", () => {
  it("returns all when prefix is just '/'", () => {
    expect(filterSlashCommands("/")).toHaveLength(6);
  });

  it("filters by prefix", () => {
    const results = filterSlashCommands("/d");
    expect(results.map((c) => c.cmd)).toEqual(["/dup", "/duplicate"]);
  });

  it("returns empty when no match", () => {
    expect(filterSlashCommands("/xyz")).toEqual([]);
  });
});
