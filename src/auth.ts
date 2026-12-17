import { connect } from "node:net";

// Credentials never enter this process. Muse's OAuth connection
// holds the real token in the Secure Vault; this code only fetches a
// surrogate (hsurr:*) from the local auth service, which is swapped for the
// real token on approved requests to registered Google hosts.
export const SCOPES = [
  "https://www.googleapis.com/auth/classroom.courses.readonly",
  "https://www.googleapis.com/auth/classroom.coursework.me.readonly",
  "https://www.googleapis.com/auth/classroom.student-submissions.me.readonly",
  "https://www.googleapis.com/auth/classroom.announcements.readonly",
  "https://www.googleapis.com/auth/classroom.courseworkmaterials.readonly",
  "https://www.googleapis.com/auth/classroom.topics.readonly",
];

export type TokenProvider = () => Promise<string>;

// The registered connection name. Override when the connection was
// registered under a different name.
const CREDENTIAL_NAME =
  process.env.CLASSROOM_CREDENTIAL_NAME ?? "custom.google-classroom";
const AUTH_SOCKET = process.env.JARVIS_AUTHD_SOCK ?? "/run/hatch/auth/authd.sock";

function fetchSurrogate(): Promise<string> {
  const body = JSON.stringify({ name: CREDENTIAL_NAME });
  const request =
    "POST /v1/credentials/surrogate HTTP/1.1\r\n" +
    "Host: authd.local\r\n" +
    "Content-Type: application/json\r\n" +
    `Content-Length: ${Buffer.byteLength(body)}\r\n` +
    "Connection: close\r\n\r\n" +
    body;
  return new Promise((resolve, reject) => {
    const socket = connect(AUTH_SOCKET);
    const chunks: Buffer[] = [];
    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error("Timed out fetching credential surrogate."));
    }, 5000);
    socket.on("connect", () => socket.write(request));
    socket.on("data", (chunk) => chunks.push(chunk as Buffer));
    socket.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    socket.on("end", () => {
      clearTimeout(timer);
      const raw = Buffer.concat(chunks).toString("utf8");
      const split = raw.indexOf("\r\n\r\n");
      if (split < 0) return reject(new Error("Malformed auth service response."));
      const status = Number(raw.slice(0, raw.indexOf("\r\n")).split(" ")[1]);
      const text = raw.slice(split + 4);
      if (status !== 200) {
        return reject(new Error(`Auth service returned HTTP ${status}. Is the Google Classroom connection set up?`));
      }
      try {
        const payload = JSON.parse(text);
        const entry = (payload.credentials ?? []).find((e: any) => e.name === "access_token");
        const surrogate = String(entry?.surrogate ?? "").trim();
        if (!surrogate.startsWith("hsurr:")) {
          return reject(new Error("Auth service returned a non-surrogate value; refusing to use it."));
        }
        resolve(surrogate);
      } catch {
        reject(new Error("Auth service response was not JSON."));
      }
    });
  });
}

export function createTokenProvider(): TokenProvider {
  let cached: { token: string; expires: number } | undefined;
  return async () => {
    if (cached && cached.expires > Date.now()) return cached.token;
    const token = await fetchSurrogate();
    cached = { token, expires: Date.now() + 5 * 60_000 };
    return token;
  };
}
