# Privacy Policy

Last updated: 2026-12-18

This project is a read-only MCP server that lets a student read their own
Google Classroom data through Muse, Meta's personal AI agent. Each user
creates their own Google Cloud project and OAuth client, and authorizes
access to their own account. There is no shared server operated by this
project, and the project authors never receive your data.

## What data is accessed

With your authorization, the server requests six read-only Google Classroom
scopes:

- `classroom.courses.readonly` — your classes
- `classroom.coursework.me.readonly` — your coursework
- `classroom.student-submissions.me.readonly` — your submission status and
  returned grades
- `classroom.announcements.readonly` — class announcements
- `classroom.courseworkmaterials.readonly` — course materials
- `classroom.topics.readonly` — course topics

The data is used only to answer your own questions about your classes,
assignments, due dates, missing work, grades, announcements, and materials.
The server cannot submit, edit, or delete anything in Google Classroom.

## How data is handled

- Data is fetched from Google's APIs at the moment you ask a question and
  shown to you through your Muse. This project does not store your
  Classroom data on any server of its own.
- Your data is not sold, shared with third parties, or used for
  advertising.
- OAuth credentials (client ID, client secret, and tokens) are stored in
  Muse's Secure Vault. This code never sees the real token: it fetches a
  surrogate token locally, and the real token is substituted only on
  approved requests to Google's hosts. No secret is written to a file, an
  environment variable, or a terminal by this project.

## Revoking access

You can remove access at any time at
[myaccount.google.com/permissions](https://myaccount.google.com/permissions).
Deleting your Google Cloud project or OAuth client also ends access.

## Contact

Questions about this policy: open an issue in this repository, or email
mozk@muse.ai.
