# Changelog

## Unreleased

Forked from
[AnonymousOnyx22/google-classroom-student-mcp](https://github.com/AnonymousOnyx22/google-classroom-student-mcp)
(upstream history: [docs/upstream-CHANGELOG.md](./docs/upstream-CHANGELOG.md)).

- Adapted for Muse, Meta's personal AI agent.
- Removed the upstream `login` and `setup` commands, which printed the
  client secret and refresh token in plain text.
- Credentials stay in Muse's Secure Vault; this code only fetches a
  surrogate token and refuses non-surrogate values.
- Reduced OAuth scopes to six read-only scopes and removed the
  `get_course_teachers` tool (13 tools, all read-only).
