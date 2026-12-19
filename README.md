# Google Classroom student MCP for Muse

Ask Muse what's actually left to do in Google Classroom.

A fork of
[AnonymousOnyx22/google-classroom-student-mcp](https://github.com/AnonymousOnyx22/google-classroom-student-mcp),
adapted for [Muse](https://muse.ai), Meta's personal AI agent. It is a
read-only MCP server: it lets Muse read your classes,
assignments, due dates, missing work, returned grades with teacher comments,
announcements, course materials, and assignment attachments. It can never
turn in, edit, or delete anything.

Credentials stay in Muse's Secure Vault. No client secret or refresh token
ever enters a file, an environment variable, a command argument, or a
terminal.

Not affiliated with Google or Meta. This is an unofficial fork.

## Install

Send this to your Muse:

> Set up https://github.com/q7to5/google-classroom-student-mcp-for-muse
> so you can read my Google Classroom, read-only. Follow the "For your agent"
> section in its README, and ask me only for the steps that need my hands:
> creating the Google Cloud project and approving OAuth access.

That is the whole install from your side. Muse does the rest, and walks you
through the two steps only you can do.

## Try it

Once it is set up, ask things like:

- "What do I still need to turn in?"
- "What's overdue?"
- "What's due this week across all my classes?"
- "What did my teacher say about my work?"
- "What do I need to score to get a 90?"
- "What's new since yesterday?"

## What is different from upstream

Upstream is a general MCP server for Claude Desktop, Claude Code, Cursor,
and similar apps. You sign in yourself, and the client ID, client secret,
and refresh token live in your MCP config.

This fork is Muse-specific, and hardened accordingly:

- The upstream `login` and `setup` commands are **removed**. They printed
  the client secret and refresh token to the terminal in plain text.
- No secret enters this process, its files, or its environment. Muse's
  OAuth connection holds the real token in the Secure Vault; this code only
  fetches a surrogate token (`hsurr:*`) from Muse's local auth service and
  refuses anything that is not a surrogate. The real token is swapped in
  only on approved requests to registered Google hosts.
- OAuth scopes are reduced to seven read-only scopes (courses, your
  coursework, your submissions, announcements, coursework materials, topics,
  and Drive). Upstream also asked for roster and profile-email scopes. The
  Drive scope is there so assignment attachments can be read; see step 3
  for what it grants and how to leave it out.
- The `get_course_teachers` tool is removed, along with the scopes it
  needed. There are 13 tools, all read-only.
- All Classroom API calls are GET requests.

The upstream README is kept for provenance in
[docs/upstream-README.md](./docs/upstream-README.md). Do not follow its
setup instructions: the commands it describes do not exist in this fork,
and the npm package it names is the upstream one, not this fork.

## For your agent

This section is written for the agent setting this up. It was written for
Muse and tested there; follow it in order, and ask the user only where it
says to.

The MCP tools themselves should be portable to other personal agents
(dots, Grok Bot, and similar), though this has not been tested. What is Muse-specific is the auth layer: `src/auth.ts`
fetches a surrogate token from Muse's local auth service, and the OAuth
connection is registered through Muse's Secure Vault. On another agent,
replace `createTokenProvider` in `src/auth.ts` with that platform's own
OAuth or secret-store mechanism, keep the read-only scopes, and do not
fall back to printing or storing secrets in plain text.

### 1. Get and build the code

Clone this repository into the user's custom connectors directory, then
build it:

```bash
npm ci --ignore-scripts
npm run build
```

Do not run install scripts, and do not use `npx` to fetch a published
package: there is no npm package for this fork, and the similarly named
package is upstream.

### 2. Ask the user to create a Google Cloud project

Google requires every app to ask for its own permission, so the user
creates a small private OAuth app that only they use. Walk them through
this; it takes about ten minutes, once.

Recommend owning the project with a personal Google account, not the
school account, so it survives graduation. The account that authorizes
access is the school account, because that is where the Classroom data is.
The project owner and the authorizing account do not need to be the same.

1. Open the [Google Cloud console](https://console.cloud.google.com/) and
   create a project. Ignore the free-trial offer: the Classroom API and an
   OAuth client need no billing account, and a trial project can be shut
   down when the trial ends.
2. Enable the **Google Classroom API** and the **Google Drive API**
   (APIs & Services > Library). The Drive API is what lets attachments
   be downloaded; skip it only if you also leave out the Drive scope in
   step 3.
3. Set up the **OAuth consent screen** as **External**, and add the school
   account as a **test user**. Then publish it to production before the
   first authorization, so the grant does not expire after about 7 days
   the way testing-mode grants involving sensitive scopes do:
   - On the **Branding** page, fill in the app name, user support email,
     and developer contact, plus homepage, privacy policy, and terms of
     service URLs, with their domain added as an **authorized domain**
     (keep `meta.ai`). The simplest option is to point them at this
     repository:

     - Homepage: `https://github.com/q7to5/google-classroom-student-mcp-for-muse`
     - Privacy policy: `https://github.com/q7to5/google-classroom-student-mcp-for-muse/blob/main/PRIVACY.md`
     - Terms of service: `https://github.com/q7to5/google-classroom-student-mcp-for-muse/blob/main/TERMS.md`
     - Authorized domains: `meta.ai` and `github.com`

     Publishing unverified does not check domain ownership, so this
     works as-is (verified 2026-12-18), and the policy describes this
     software accurately. The trade-offs: the contact in the policy is
     not you, your app depends on this repository staying up, and if you
     ever submit the app for verification, Google will require the
     homepage and policy on a domain you own and have verified. For that
     cleaner setup, host your own copies of [PRIVACY.md](./PRIVACY.md)
     and [TERMS.md](./TERMS.md) with your contact address, on a site you
     control, ideally with a `noindex` robots meta tag so identical
     policy pages do not pile up in search results; creating a public
     repository just to host the policy adds one more near-duplicate to
     search indexes.
   - On the **Audience** page, click **Publish app** and confirm. The app
     stays unverified, which is fine for single-user use: expect an
     unverified-app warning during authorization and a 100-user cap. Do
     not submit a verification request.
   - If you already authorized while in testing mode, reconnect once
     after publishing: the longer-lived grant only applies to
     authorizations issued after the change.
4. Under **Credentials**, create an **OAuth client ID** of type **Web
   application**, with this authorized redirect URI:

   ```text
   https://agent.meta.ai/api/hatch/oauth/callback
   ```

The user will get a client ID and client secret. They enter those on
Muse's secure connection page in the next step, never in chat.

### 3. Register the OAuth connection

Register a custom OAuth connection (`oauth2_code`) with these details:

```json
{
  "provider": "google-classroom",
  "auth_scheme": "oauth2_code",
  "issuer_domain": "accounts.google.com",
  "authorization_url": "https://accounts.google.com/o/oauth2/v2/auth?access_type=offline&prompt=consent",
  "token_url": "https://accounts.google.com/o/oauth2/token",
  "token_endpoint_auth_method": "client_secret_post",
  "scopes": "https://www.googleapis.com/auth/classroom.courses.readonly https://www.googleapis.com/auth/classroom.coursework.me.readonly https://www.googleapis.com/auth/classroom.student-submissions.me.readonly https://www.googleapis.com/auth/classroom.announcements.readonly https://www.googleapis.com/auth/classroom.courseworkmaterials.readonly https://www.googleapis.com/auth/classroom.topics.readonly https://www.googleapis.com/auth/drive.readonly",
  "api_hosts": ["classroom.googleapis.com", "www.googleapis.com"]
}
```

About the Drive scope: assignment attachments (the problem-set PDF, say)
live in Drive, and the six Classroom scopes cannot read their contents.
`drive.readonly` is a restricted scope: it allows viewing and downloading
everything in the authorizing account's Drive, not just Classroom
attachments. It is still read-only, and the token stays in the Secure
Vault, but it is a wider grant than the rest, so decide deliberately. If
you do not need attachment contents, leave `drive.readonly` out of the
scopes (and skip enabling the Drive API); everything else works the same,
and attachments show up as names and links only.

The `www.googleapis.com` host matters: Drive downloads go to
`GET https://www.googleapis.com/drive/v3/files/{fileId}?alt=media`, using
the `materials[].driveFile.driveFile.id` from the coursework or materials
response. Registering only `drive.googleapis.com` is not enough; requests
then return 404 (verified 2026-12-19).

The user enters the client ID and secret on the secure page and authorizes
with the **school account**. If the school's Workspace admin blocks
third-party apps, authorization will fail there; that is a school policy
decision, not something to work around.

### 4. Verify

```bash
node build/src/index.js doctor
```

It prints how many active classes it can see. Run with no command, the
server speaks MCP over stdio.

If the connection was registered under a different name than
`custom.google-classroom`, set `CLASSROOM_CREDENTIAL_NAME` to that name in
the server's environment.

The `access_type=offline&prompt=consent` parameters matter: without them
Google may issue only a short-lived access token and no refresh token, and
the connection drops within hours.


If calls later start failing with an authentication error, reconnect
through the same details first.

## Tools

All tools are read-only. The same list is in plain text in
[llms.txt](./llms.txt).

| Tool | What it does |
| --- | --- |
| `get_my_courses` | Your active classes and their IDs |
| `get_todo` | Everything assigned that you haven't turned in |
| `export_due_dates_calendar` | Build an ICS calendar file of upcoming due dates |
| `get_upcoming_due_dates` | Work due soon, soonest first |
| `get_missing_assignments` | Past-due work you haven't turned in |
| `get_assignments` | Assignments for a class, with due dates and status |
| `get_assignment_details` | Everything about one assignment: description, attachments, due date, points, and status |
| `get_submission_status` | Whether your teacher got your work: turned-in time, late flag, grade, and the teacher's comment |
| `get_my_grades` | Points earned on returned work in each class, with the teacher's comments |
| `get_target_grade` | Points needed on the work left to reach a target percent |
| `get_announcements` | Recent announcements |
| `get_course_materials` | Materials posted in a class |
| `get_whats_new` | One catch-up digest: new announcements, new grades, overdue work, and what is due next |

`get_todo`, `export_due_dates_calendar`, `get_upcoming_due_dates`,
`get_missing_assignments`, `get_my_grades`, `get_target_grade`,
`get_announcements` and `get_whats_new` take an optional `course_ids` list
to check specific classes only. `get_upcoming_due_dates` and
`get_whats_new` also take an optional `days_ahead` number.
`get_announcements` and `get_whats_new` also take an optional `since_days`
number for how far back to look. `get_target_grade` takes a required
`target_percent` from 0 to 100, which is the class percent you want. Some
tools also accept `course_name` to pick a class by part of its name.

Google Classroom has no overall course grade, so `get_my_grades` adds up
graded work only and says so.

## Limits

- **Read-only, by design.** Submission is not possible through the
  Classroom API for a student-built app: `turnIn` only works for the
  project that created the assignment. If you want Muse to submit
  something, that is a browser task, after you check the content.
- **Testing-mode OAuth can expire.** See step 4 above.
- **Your school can say no.** A Workspace admin can block third-party
  apps. If authorization is refused, ask the admin; do not try to route
  around it.
- Google also offers an official Classroom MCP API. In our testing the
  same authorization that works against the REST API returned 401 from the
  official MCP endpoint, so this fork uses the REST API. That may change.

## Privacy and security

- Credentials stay in Muse's Secure Vault and are only ever sent to
  Google. This code never sees the real token.
- Nothing is sent to any other server by this project. The only hosts it
  talks to are Google's.
- Only the seven read-only scopes above are requested (six if you leave
  out Drive). You can remove access any time at
  myaccount.google.com/permissions.
- See [PRIVACY.md](./PRIVACY.md) and [TERMS.md](./TERMS.md).

## Development

```bash
npm ci --ignore-scripts
npm run build
npm test
```

Tests run against a fake Google server, so they need no account or
network. The test runner needs Node 22.12 or newer; the server itself runs
on Node 20 or newer.

## License

MIT. See [LICENSE](./LICENSE).

Forked from
[AnonymousOnyx22/google-classroom-student-mcp](https://github.com/AnonymousOnyx22/google-classroom-student-mcp);
the original copyright notice is kept in the license file. Thanks to the
upstream author for the student-focused tool set this builds on.
