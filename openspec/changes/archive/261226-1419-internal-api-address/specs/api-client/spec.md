# Delta for api-client

Shared data of the examples: the shared data of `openspec/specs/api-client/spec.md`. `API_INTERNAL_URL` is not set, except where a scenario gives a value.

## MODIFIED Requirements

### Requirement: Request URL and headers

The API layer SHALL send each request to the base URL, then the path, then the query. The base URL SHALL be `NEXT_PUBLIC_API_URL`, or `http://localhost:3000` when it is not set. On the server of the front app, `API_INTERNAL_URL` SHALL replace it when it is set. The browser SHALL NOT use `API_INTERNAL_URL`.
The query SHALL skip the values `undefined` and `null`, and SHALL write an array as repeated keys.
Each request SHALL have the header `Accept: application/json`. A request with a body SHALL have the header `Content-Type: application/json` and the body as JSON. A header of the call SHALL replace a default header with the same name.
Each request SHALL have `credentials: 'include'`, so the browser sends the session cookie to the back app.

#### Scenario: GET request with a query

- **WHEN** the code calls `api.get('/vacancies', { query: { page: 2, tag: ['react', 'node'], city: undefined } })`
- **THEN** `fetch` gets the URL `http://localhost:3000/vacancies?page=2&tag=react&tag=node`
- **AND** the method is `GET`, the header `Accept` is `application/json`, and there is no body

#### Scenario: POST request with a body

- **WHEN** the code calls `api.post('/companies', { name: 'Acme' })`
- **THEN** `fetch` gets the URL `http://localhost:3000/companies` and the method `POST`
- **AND** the body is `{"name":"Acme"}`, and the header `Content-Type` is `application/json`

#### Scenario: Default base URL

- **GIVEN** `NEXT_PUBLIC_API_URL` is not set
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** `fetch` gets the URL `http://localhost:3000/vacancies`

#### Scenario: Header of the call

- **WHEN** the code calls `api.get('/vacancies', { headers: { Accept: 'text/csv' } })`
- **THEN** the header `Accept` of the request is `text/csv`

#### Scenario: Request sends the session cookie

- **WHEN** the code calls `api.get('/vacancies')`, and then `api.post('/companies', { name: 'Acme' })`
- **THEN** each `fetch` call gets `credentials: 'include'`

#### Scenario: Server uses the internal address

- **GIVEN** `API_INTERNAL_URL` is `http://back:3000`, `NEXT_PUBLIC_API_URL` is `https://houndex.example/backend`, and `window` does not exist
- **WHEN** the code calls `api.get('/me')`
- **THEN** `fetch` gets the URL `http://back:3000/me`

#### Scenario: Browser uses the public address (SEC-07.2)

- **GIVEN** `API_INTERNAL_URL` is `http://back:3000`, `NEXT_PUBLIC_API_URL` is `https://houndex.example/backend`, and `window` exists
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** `fetch` gets the URL `https://houndex.example/backend/vacancies`
