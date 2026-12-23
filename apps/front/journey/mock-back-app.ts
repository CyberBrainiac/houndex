import { createServer, type IncomingMessage } from "node:http";
import {
  createMockBackApp,
  failure,
  type MockBackApp,
} from "../src/test/mock-back-app.ts";
import { VACANCY_STORE } from "../src/test/vacancy-test-data.ts";

// The back app of the journey tests on port 3100 (openspec changes 261223-1514, DS9, and 261223-1515, RA7).
// playwright.config.ts starts it. Each cookie value has its own data, so parallel tests do not
// change the data of each other.

const PORT = 3100;
const FRONT_ORIGIN = "http://localhost:3001";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": FRONT_ORIGIN,
  "Access-Control-Allow-Credentials": "true",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE",
};

const appByCookie = new Map<string, MockBackApp>();

/** The app of the session cookie, or `undefined` for a request with no session. */
function appOf(request: IncomingMessage): MockBackApp | undefined {
  const value = /(?:^|; )__Host-session=([\w-]+)/.exec(
    request.headers.cookie ?? "",
  )?.[1];
  if (!value) return undefined;
  const app = appByCookie.get(value) ?? createMockBackApp(VACANCY_STORE);
  appByCookie.set(value, app);
  return app;
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  let text = "";
  for await (const chunk of request) text += String(chunk);
  return text === "" ? undefined : JSON.parse(text);
}

createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://localhost:${PORT}`);
  const send = (status: number, body?: unknown) => {
    response.writeHead(status, {
      ...CORS_HEADERS,
      "Content-Type": "application/json",
    });
    response.end(body === undefined ? undefined : JSON.stringify(body));
  };

  if (request.method === "OPTIONS") return send(204);
  if (url.pathname === "/health") return send(200, { status: "ok" });
  const app = appOf(request);
  const { status, body } = app
    ? app.handle({
        method: request.method ?? "GET",
        path: url.pathname,
        query: url.searchParams,
        body: await readJson(request),
      })
    : failure(401, "UNAUTHORIZED", "Unauthorized");
  send(status, status === 204 ? undefined : body);
}).listen(PORT);
