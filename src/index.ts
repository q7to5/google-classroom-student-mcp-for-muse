#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createTokenProvider } from "./auth.js";
import { createClassroomApi } from "./classroom.js";
import { createServer, VERSION } from "./server.js";

async function main(): Promise<void> {
  const cmd = process.argv[2];
  if (cmd === "--help" || cmd === "-h") {
    console.log(`google-classroom-student-mcp-for-muse ${VERSION}\n\nRead-only Google Classroom MCP server. Credentials come from Muse's\nSecure Vault via a surrogate token; no secrets in environment or files.\n\nCommands\n  (no command)  Start the MCP server over stdio\n  doctor        Check that the connection works\n  --help, --version`);
    return;
  }
  if (cmd === "--version" || cmd === "-v") return console.log(VERSION);
  const api = createClassroomApi(createTokenProvider());
  if (cmd === "doctor") {
    try {
      const courses = await api.list<{ name: string }>("/v1/courses", "courses", { courseStates: "ACTIVE", studentId: "me" }, 1);
      console.log(`Connected. Found ${courses.length} active class${courses.length === 1 ? "" : "es"}.`);
    } catch (e) {
      console.error(`Could not connect. ${(e as Error).message}`);
      process.exit(1);
    }
    return;
  }
  const server = createServer(api);
  await server.connect(new StdioServerTransport());
  console.error(`google-classroom-student-mcp-for-muse ${VERSION} running`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
