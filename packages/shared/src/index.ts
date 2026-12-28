// Public entry of @repo/shared. Export every shared file from here.
// Relative imports need the .js extension (nodenext).
export type { Account } from './account.js';
export type {
  ApiResponse,
  BaseResponse,
  ErrorDebug,
  ErrorMetadata,
  ErrorResponse,
  SuccessResponse,
} from './api-response.js';
export type {
  AppError,
  ErrorCause,
  ErrorDetails,
  ErrorSource,
} from './app-error.js';
export {
  CODE_BY_STATUS,
  ERROR_TABLE,
  ErrorCodes,
  isErrorCode,
} from './error-codes.js';
export type { ErrorCode, ErrorDefinition } from './error-codes.js';
export { HTTP_STATUS_MESSAGES } from './http-status-messages.js';
export type { NotificationSettings } from './notification-settings.js';
export type {
  ScrapeCycleState,
  ScrapeCycleStatus,
  ScrapeSiteState,
  ScrapeSiteStatus,
  ScrapeStatus,
} from './scrape-status.js';
export type { SearchState, SiteSearchProgress } from './search-progress.js';
export { SEARCH_REQUEST_LIMITS } from './search-request.js';
export type { SearchRequest, SearchSiteFilter } from './search-request.js';
export type {
  SiteFilterGroup,
  SiteFilterInfo,
  SiteFilterOption,
} from './site-filter.js';
export { wait } from './utils/async.js';
export {
  formatKyivDate,
  formatKyivDateTime,
  kyivDay,
  parseKyivDateTime,
} from './utils/date.js';
export { errorType } from './utils/error.js';
export { parseRetryAfter } from './utils/http.js';
export { parseId } from './utils/number.js';
export { findPrototypeKey } from './utils/object.js';
export { parseSalaryText } from './utils/salary.js';
export type { SalaryCurrency, SalaryText } from './utils/salary.js';
export { collapseSpaces, escapeHtml } from './utils/string.js';
export { safeHttpUrl, safeRedirectPath } from './utils/url.js';
export { APPLICATION_STATUSES, VACANCY_STATUSES } from './vacancy-status.js';
export type { ChosenStatus, VacancyStatus } from './vacancy-status.js';
export { placeText, salaryText, siteName } from './vacancy-text.js';
export type {
  Vacancy,
  VacancyDetails,
  VacancyFoundBy,
  VacancyPage,
  VacancySalary,
  VacancySource,
} from './vacancy.js';
