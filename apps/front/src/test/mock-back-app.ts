import {
  APPLICATION_STATUSES,
  type Account,
  type ChosenStatus,
  type ErrorCode,
  type NotificationSettings,
  type ScrapeStatus,
  SEARCH_REQUEST_LIMITS,
  type SearchRequest,
  type SiteSearchProgress,
  type Vacancy,
  type VacancyDetails,
  type VacancySalary,
} from "@repo/shared";

// The back app of the tests of the front app: the answers come from data in memory
// (openspec changes 261223-1514, DS9, and 261223-1515, RA7). The unit tests put it behind the
// global `fetch` (feature-test-utils.tsx). The journey tests run it as an HTTP server
// (journey/mock-back-app.ts). Node runs this file with no build, so it has no `@/` import.

export interface MockRequest {
  method: string;
  /** With no query, for example `/me`. */
  path: string;
  query: URLSearchParams;
  body: unknown;
}

export interface MockResponse {
  status: number;
  /** The response body of the back app (`backend-error-handling.md` §4). Not sent with 204. */
  body: unknown;
}

export interface MockData {
  searchRequests: SearchRequest[];
  vacancies: VacancyDetails[];
  scrapeStatus: ScrapeStatus;
  searchProgress: SiteSearchProgress[];
  notificationSettings: NotificationSettings;
}

export interface MockBackApp {
  /** The data of the app. A request changes it. */
  readonly data: MockData;
  /** All requests, the first one first. */
  readonly requests: MockRequest[];
  handle(request: MockRequest): MockResponse;
  /** Gives this response to each request of the route, for example `POST /search-requests`. */
  answer(route: string, response: MockResponse): void;
}

const ACCOUNT: Account = {
  id: "demo-customer",
  name: "Demo customer",
  email: "customer@demo.example",
  roles: [],
  createdAt: "2026-12-22T08:00:00.000Z",
};

const NO_CONTENT: MockResponse = { status: 204, body: null };

export function success(data: unknown, status = 200): MockResponse {
  return { status, body: { success: true, data, statusCode: status } };
}

export function failure(
  status: number,
  errorCode: ErrorCode,
  message: string,
): MockResponse {
  return {
    status,
    body: {
      success: false,
      data: null,
      statusCode: status,
      message,
      metadata: { timestamp: new Date().toISOString(), path: "", errorCode },
    },
  };
}

function notFound(text: string): MockResponse {
  return failure(404, "RESOURCE_NOT_FOUND", `${text} not found`);
}

/** The rates of the examples. The real ones are in the table `currency_rate`. */
const USD_RATE: Record<VacancySalary["currency"], number> = {
  USD: 1,
  EUR: 1.1,
  UAH: 0.024,
};

/** True when the highest amount is the minimum or more. All salaries of the examples are for a month. */
function hasSalary({ salary }: Vacancy, minUsd: number): boolean {
  const amount = salary?.max ?? salary?.min;
  if (!salary || amount == null) return false;
  return amount * USD_RATE[salary.currency] >= minUsd;
}

function hasKeyword(vacancy: Vacancy, keyword: string): boolean {
  return vacancy.keywords.includes(keyword.toLowerCase());
}

function fitsRequest(vacancy: Vacancy, request: SearchRequest): boolean {
  const title = vacancy.title.toLowerCase();
  return (
    request.keywords.some((keyword) => hasKeyword(vacancy, keyword)) &&
    !request.excludeWords.some((word) => title.includes(word.toLowerCase())) &&
    // A vacancy with no salary stays in the feed (openspec change 261224-1240).
    (request.minSalaryUsd === null ||
      vacancy.salary === null ||
      hasSalary(vacancy, request.minSalaryUsd))
  );
}

/** One page, the newest first, with no fields of the vacancy page. */
function pageOf(found: VacancyDetails[], query: URLSearchParams) {
  const take = Number(query.get("take") ?? 20);
  const skip = Number(query.get("skip") ?? 0);
  const items = found
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(skip, skip + take)
    .map((vacancy) => {
      const item: Partial<VacancyDetails> = { ...vacancy };
      delete item.description;
      delete item.hrEmail;
      delete item.foundBy;
      return item;
    });
  return success({ items, total: found.length });
}

function listVacancies(
  { vacancies, searchRequests }: MockData,
  query: URLSearchParams,
): MockResponse {
  const status = query.get("status");
  const minSalary = query.get("minSalary");
  const keyword = query.get("keyword");
  const found = vacancies.filter(
    (vacancy) =>
      !vacancy.closed &&
      (status
        ? vacancy.status === status
        : vacancy.status !== "not_interested") &&
      (minSalary === null || hasSalary(vacancy, Number(minSalary))) &&
      (keyword === null || hasKeyword(vacancy, keyword)) &&
      searchRequests.some((request) => fitsRequest(vacancy, request)),
  );
  return pageOf(found, query);
}

function listApplications(
  { vacancies }: MockData,
  query: URLSearchParams,
): MockResponse {
  const statuses: readonly string[] = APPLICATION_STATUSES;
  const found = vacancies.filter(({ status }) => statuses.includes(status));
  return pageOf(found, query);
}

/** The body of POST and PUT: a missing list of site filters is an empty list (261223-0914, SA9). */
function searchRequestOf(id: number, body: unknown): SearchRequest {
  const fields = body as Partial<SearchRequest> &
    Omit<SearchRequest, "id" | "siteFilters">;
  return { ...fields, siteFilters: fields.siteFilters ?? [], id };
}

function createSearchRequest(data: MockData, body: unknown): MockResponse {
  const max = SEARCH_REQUEST_LIMITS.requests;
  if (data.searchRequests.length >= max) {
    return failure(
      400,
      "BAD_REQUEST",
      `You have ${max} of ${max} search requests. Delete one to create another.`,
    );
  }
  const id = Math.max(0, ...data.searchRequests.map((item) => item.id)) + 1;
  const created = searchRequestOf(id, body);
  data.searchRequests.push(created);
  return success(created, 201);
}

/** GET, PUT and DELETE of `/search-requests/:id`. */
function oneSearchRequest(
  data: MockData,
  id: number,
  { method, body }: MockRequest,
): MockResponse {
  const index = data.searchRequests.findIndex((item) => item.id === id);
  if (index < 0) return notFound(`Search request ${id}`);
  if (method === "PUT") data.searchRequests[index] = searchRequestOf(id, body);
  if (method === "DELETE") {
    data.searchRequests.splice(index, 1);
    return NO_CONTENT;
  }
  return success(data.searchRequests[index]);
}

/** One mock back app with its own data. The default data has no item. */
export function createMockBackApp(first: Partial<MockData> = {}): MockBackApp {
  // A copy: a request must not change the data of the caller.
  const data: MockData = structuredClone({
    searchRequests: [],
    vacancies: [],
    scrapeStatus: { cycle: null, sites: [] },
    searchProgress: [],
    notificationSettings: { emailDigest: false, emailStopped: false },
    ...first,
  });
  const requests: MockRequest[] = [];
  const answers = new Map<string, MockResponse>();

  function route(request: MockRequest): MockResponse {
    const { method, path, query, body } = request;
    const [, name, idText, part] = path.split("/");
    const id = Number(idText);
    switch (
      `${method} /${name}${idText ? "/:id" : ""}${part ? `/${part}` : ""}`
    ) {
      case "GET /me":
        return success(ACCOUNT);
      case "DELETE /me":
        return NO_CONTENT;
      case "GET /search-requests":
        return success(data.searchRequests);
      case "POST /search-requests":
        return createSearchRequest(data, body);
      case "GET /search-requests/:id":
      case "PUT /search-requests/:id":
      case "DELETE /search-requests/:id":
        return oneSearchRequest(data, id, request);
      case "GET /notification-settings":
        return success(data.notificationSettings);
      case "PUT /notification-settings":
        Object.assign(data.notificationSettings, body);
        return success(data.notificationSettings);
      // `:id` is any second part of a path.
      case "POST /email-digests/:id":
        return NO_CONTENT;
      case "GET /search-progress":
        return success(data.searchProgress);
      case "GET /vacancies":
        return listVacancies(data, query);
      case "GET /applications":
        return listApplications(data, query);
      case "GET /vacancies/:id": {
        const vacancy = data.vacancies.find((item) => item.id === id);
        return vacancy ? success(vacancy) : notFound(`Vacancy ${id}`);
      }
      case "PUT /vacancies/:id/status": {
        const vacancy = data.vacancies.find((item) => item.id === id);
        if (!vacancy) return notFound(`Vacancy ${id}`);
        vacancy.status = (body as { status: ChosenStatus }).status;
        return NO_CONTENT;
      }
      case "GET /admin/:id":
        if (idText === "scrape-status") return success(data.scrapeStatus);
    }
    return failure(404, "RESOURCE_NOT_FOUND", `Cannot ${method} ${path}`);
  }

  return {
    data,
    requests,
    handle(request) {
      requests.push(request);
      return answers.get(`${request.method} ${request.path}`) ?? route(request);
    },
    answer(name, response) {
      answers.set(name, response);
    },
  };
}
