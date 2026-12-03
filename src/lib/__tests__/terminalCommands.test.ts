import { describe, expect, it, vi } from "vitest";
import {
  COMMANDS,
  COMMAND_MAP,
  commonPrefix,
  completionsFor,
} from "@/lib/terminalCommands";

const ctx = () => ({ openApp: vi.fn(), clear: vi.fn() });

describe("commonPrefix", () => {
  it("is empty for no candidates", () => {
    expect(commonPrefix([])).toBe("");
  });

  it("is the whole value for one candidate", () => {
    expect(commonPrefix(["projects"])).toBe("projects");
  });

  it("stops at the first character the candidates disagree on", () => {
    expect(commonPrefix(["experience", "exit", "export"])).toBe("ex");
  });
});

describe("completionsFor", () => {
  it("completes command names while the first token is open", () => {
    const { token, matches } = completionsFor("pro");
    expect(token).toBe("pro");
    expect(matches).toEqual(["projects"]);
  });

  it("offers every command for an empty buffer", () => {
    expect(completionsFor("").matches).toHaveLength(COMMANDS.length);
  });

  it("completes the first argument once the command is known", () => {
    const { token, matches } = completionsFor("open pro");
    expect(token).toBe("pro");
    expect(matches).toEqual(["projects"]);
  });

  it("offers all arguments after a trailing space", () => {
    expect(completionsFor("theme ").matches).toEqual(["light", "dark", "system"]);
  });

  it("offers nothing for a command without arguments", () => {
    expect(completionsFor("whoami ").matches).toEqual([]);
  });

  it("offers nothing past the first argument", () => {
    expect(completionsFor("open projects ").matches).toEqual([]);
    expect(completionsFor("open projects ab").matches).toEqual([]);
  });
});

describe("commands", () => {
  it("have unique names", () => {
    expect(COMMAND_MAP.size).toBe(COMMANDS.length);
  });

  it("help documents every command", () => {
    const text = COMMAND_MAP.get("help")!
      .run([], ctx())
      .map((l) => l.text)
      .join("\n");
    for (const c of COMMANDS) expect(text).toContain(c.name);
  });

  it("open launches a known app", () => {
    const c = ctx();
    const lines = COMMAND_MAP.get("open")!.run(["projects"], c);
    expect(c.openApp).toHaveBeenCalledWith("projects");
    expect(lines[0].kind).toBe("output");
  });

  it("open rejects an unknown app without launching anything", () => {
    const c = ctx();
    const lines = COMMAND_MAP.get("open")!.run(["nope"], c);
    expect(c.openApp).not.toHaveBeenCalled();
    expect(lines[0]).toMatchObject({ kind: "error" });
  });

  it("open asks for an argument when given none", () => {
    const lines = COMMAND_MAP.get("open")!.run([], ctx());
    expect(lines[0]).toMatchObject({ kind: "error" });
  });

  it("theme rejects an unknown appearance", () => {
    const lines = COMMAND_MAP.get("theme")!.run(["purple"], ctx());
    expect(lines[0]).toMatchObject({ kind: "error" });
  });

  it("clear empties the screen and prints nothing", () => {
    const c = ctx();
    expect(COMMAND_MAP.get("clear")!.run([], c)).toEqual([]);
    expect(c.clear).toHaveBeenCalledOnce();
  });
});
