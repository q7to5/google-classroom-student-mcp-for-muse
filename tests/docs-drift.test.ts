import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { tools } from "../src/tools.js";

const expected = tools.map((t) => ({ name: t.name, description: t.description }));
const expectedNames = expected.map((t) => t.name);

/** Optional arguments that the docs talk about in the note under the tool list. */
const NOTED_PARAMS = ["course_ids", "days_ahead", "since_days", "target_percent"];

/** One tool line in llms.txt, for example "- get_todo: What is left to turn in." */
const TOOL_LINE = /^- ([a-z0-9_]+): (.*)$/;

/** One tool row in the README table, for example "| `get_todo` | What is left to turn in |". */
const README_ROW = /^\|\s*`([a-z0-9_]+)`\s*\|\s*(.*?)\s*\|\s*$/;

function readRootFile(name: string): string {
  return readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
}

function toolsSection(file: string): string {
  const section = readRootFile(file).split(/^## /m).find((s) => s.startsWith("Tools"));
  expect(section, `${file} has no Tools section`).toBeDefined();
  return section!;
}

function llmsEntries(): { name: string; description: string }[] {
  const out: { name: string; description: string }[] = [];
  for (const raw of toolsSection("llms.txt").split("\n")) {
    const line = raw.endsWith("\r") ? raw.slice(0, -1) : raw;
    const m = line.match(TOOL_LINE);
    if (m) out.push({ name: m[1], description: m[2] });
  }
  return out;
}

/** The prose under the tool list in a file, where the optional arguments are described. */
function noteIn(file: string): string {
  return toolsSection(file)
    .split("\n")
    .filter((line) => !TOOL_LINE.test(line))
    .filter((line) => !line.trim().startsWith("|"))
    .filter((line) => !line.trim().startsWith("#"))
    .join("\n");
}

function readmeRows(): { name: string; summary: string }[] {
  const out: { name: string; summary: string }[] = [];
  for (const raw of toolsSection("README.md").split("\n")) {
    const line = raw.endsWith("\r") ? raw.slice(0, -1) : raw;
    const m = line.match(README_ROW);
    if (m) out.push({ name: m[1], summary: m[2] });
  }
  return out;
}

function namesIn(text: string): string[] {
  return expectedNames.filter((name) => new RegExp(`\\b${name}\\b`).test(text));
}

/** Tools a note says take the given optional argument. */
function notedToolsIn(note: string, param: string): string[] {
  const claims = new Set<string>();
  for (const sentence of note.split(/(?<=[.!?])\s+/)) {
    if (!sentence.includes(param)) continue;
    for (const name of namesIn(sentence)) claims.add(name);
  }
  return [...claims];
}

/** Tools that really take the given argument. */
function toolsWithParam(param: string): string[] {
  return tools.filter((t) => Object.hasOwn(t.inputSchema, param)).map((t) => t.name);
}

describe("llms.txt stays in lockstep with the tool definitions", () => {
  it("lists every tool from src/tools.ts in llms.txt, once and in the same order", () => {
    expect(llmsEntries().map((t) => t.name)).toEqual(expectedNames);
  });

  it("uses the exact tool descriptions from src/tools.ts in llms.txt", () => {
    const listed = llmsEntries();
    for (const tool of expected) {
      const found = listed.find((t) => t.name === tool.name);
      expect(found?.description, `llms.txt description for ${tool.name}`).toBe(tool.description);
    }
  });

  it("gives a real example ask in every tool description", () => {
    for (const tool of expected) {
      const examples = tool.description.match(/'[^']+\?'/g) ?? [];
      expect(examples.length, `example asks in the description for ${tool.name}`).toBeGreaterThanOrEqual(1);
      expect(tool.description, `description for ${tool.name}`).toContain("Use this when the user asks");
    }
  });

  it("names the right tools for the optional arguments in the llms.txt note", () => {
    for (const param of NOTED_PARAMS) {
      expect(notedToolsIn(noteIn("llms.txt"), param).sort(), `llms.txt note about ${param}`).toEqual(
        toolsWithParam(param).sort(),
      );
    }
  });

  it("names the right tools for the optional arguments in the README", () => {
    for (const param of NOTED_PARAMS) {
      expect(notedToolsIn(noteIn("README.md"), param).sort(), `README note about ${param}`).toEqual(
        toolsWithParam(param).sort(),
      );
    }
  });
});

describe("the README tool table stays in lockstep with the tool definitions", () => {
  it("lists every tool from src/tools.ts in the README table, once and in the same order", () => {
    expect(readmeRows().map((r) => r.name)).toEqual(expectedNames);
  });

  it("gives every tool in the README table its own summary of what it does", () => {
    const rows = readmeRows();
    for (const row of rows) {
      expect(row.summary.length, `README table row for ${row.name} has no summary`).toBeGreaterThan(0);
      const same = rows.filter((r) => r.summary.toLowerCase() === row.summary.toLowerCase());
      expect(same.length, `README table rows share the summary "${row.summary}"`).toBe(1);
    }
  });
});

describe("the docs describe this fork, not upstream setup", () => {
  it("links llms.txt from the README", () => {
    expect(readRootFile("README.md")).toMatch(/\]\(\s*\.?\/?llms\.txt\s*\)/);
  });

  it("credits the upstream project in the README and llms.txt", () => {
    for (const file of ["README.md", "llms.txt"]) {
      expect(readRootFile(file), `${file} has no upstream credit`).toContain(
        "AnonymousOnyx22/google-classroom-student-mcp",
      );
    }
  });

  it("does not tell anyone to run the removed upstream commands", () => {
    for (const file of ["README.md", "llms.txt"]) {
      const text = readRootFile(file);
      expect(text, `${file} mentions the upstream npx setup`).not.toMatch(
        /npx\s+(-y\s+)?google-classroom-student-mcp\s+(setup|login)/,
      );
      // The README may mention the removed tool when explaining the fork;
      // llms.txt is the tool list, so it must not list it at all.
      if (file === "llms.txt") {
        expect(text, `${file} lists the removed teacher tool`).not.toContain("get_course_teachers");
      }
    }
  });
});
