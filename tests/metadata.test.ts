import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

function readRootFile(name: string): string {
  return readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
}

function readRootJson(name: string): any {
  return JSON.parse(readRootFile(name));
}

describe("package metadata describes this fork", () => {
  it("uses the fork name for the package and the binary", () => {
    const pkg = readRootJson("package.json");
    expect(pkg.name).toBe("google-classroom-student-mcp-for-muse");
    expect(pkg.bin["google-classroom-student-mcp-for-muse"]).toBe("build/src/index.js");
  });

  it("is not set up to publish to npm as the upstream package", () => {
    const pkg = readRootJson("package.json");
    expect(pkg.private).toBe(true);
  });

  it("does not point at upstream accounts or listings", () => {
    const pkg = readRootJson("package.json");
    for (const field of ["author", "repository", "homepage", "mcpName", "bugs"]) {
      expect(pkg[field], `package.json still has ${field}`).toBeUndefined();
    }
  });

  it("describes a read-only Google Classroom MCP server for Muse", () => {
    const pkg = readRootJson("package.json");
    const description = pkg.description.toLowerCase();
    expect(description).toContain("google classroom mcp");
    expect(description).toContain("read-only");
    expect(description).toContain("muse");
  });

  it("lists each keyword only once", () => {
    const pkg = readRootJson("package.json");
    const keywords = pkg.keywords.map((k: string) => k.toLowerCase());
    expect(new Set(keywords).size).toBe(keywords.length);
  });

  it("mentions the google classroom mcp phrase in the README and llms.txt", () => {
    expect(readRootFile("README.md").toLowerCase()).toContain("google classroom");
    expect(readRootFile("llms.txt").toLowerCase()).toContain("google classroom mcp");
  });

  it("keeps the upstream copyright notice in the license", () => {
    const license = readRootFile("LICENSE");
    expect(license).toContain("MIT License");
    expect(license).toContain("Copyright (c) 2026 AnonymousOnyx22");
  });
});
