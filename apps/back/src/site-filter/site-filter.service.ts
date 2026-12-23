import { Injectable, Logger } from '@nestjs/common';
import { ErrorCodes } from '@repo/shared';
import type { SiteFilterGroup } from '@repo/shared';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { PrismaService } from '../common/database/prisma.service.js';
import type { PageQueryDto } from '../common/dto/page-query.dto.js';
import { CustomException } from '../common/errors/custom.exception.js';
import { SITE_IDS } from '../site-query/site-query.types.js';
import type { SiteFilter, SiteId } from '../site-query/site-query.types.js';
import { CatalogFiltersDto } from './dto/create-site-filter-catalog.dto.js';
import type { CreateSiteFilterCatalogDto } from './dto/create-site-filter-catalog.dto.js';
import { checkCatalogRules } from './site-filter-rules.js';
import type { CatalogFilter } from './site-filter.types.js';
import { findCatalogOption, toSiteParams } from './site-params.js';
import type { SiteParam } from './site-params.js';

// The filters of the sites and their versions (openspec changes 261223-0912, SF1–SF9;
// 261223-0913, FR1, FR2).

/** The filters that the scraper and the search requests use now. */
export interface ActiveCatalog {
  readonly site: SiteId;
  /** 0: the site has no catalog. */
  readonly version: number;
  readonly filters: readonly CatalogFilter[];
}

/** One version for the admin. */
export interface CatalogVersion {
  site: SiteId;
  version: number;
  /** The JSON of the row, also when it is wrong. */
  filters: unknown;
  note: string | null;
  /** ISO text in UTC. */
  createdAt: string;
}

/** The columns of a version. */
const VERSION_COLUMNS = {
  site: true,
  version: true,
  filters: true,
  note: true,
  createdAt: true,
} as const;

/** The filters of a row, or `null` for a JSON with a wrong shape (SF4). */
function readCatalog(json: unknown): CatalogFilter[] | null {
  const catalog = plainToInstance(CatalogFiltersDto, { filters: json });
  const errors = validateSync(catalog, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  return errors.length === 0 ? catalog.filters : null;
}

/** The JSON of a filter for the database: only the fields of design.md §3. */
function toJson(filter: CatalogFilter) {
  return {
    name: filter.name,
    label: filter.label,
    param: filter.param,
    multiple: filter.multiple,
    options: filter.options.map((option) => ({
      value: option.value,
      label: option.label,
      siteValue: option.siteValue,
      ...(option.retired && { retired: true }),
    })),
    ...(filter.retired && { retired: true }),
  };
}

@Injectable()
export class SiteFilterService {
  private readonly logger = new Logger(SiteFilterService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * The newest version with a correct JSON. A wrong row is logged, and the version before it
   * is used, so an edit by hand does not stop the scraper (SF1, SF4).
   */
  async active(site: SiteId): Promise<ActiveCatalog> {
    let wrongVersion: number | undefined;
    for (;;) {
      const row = await this.prisma.siteFilterCatalog.findFirst({
        where: { site, version: { lt: wrongVersion } },
        orderBy: { version: 'desc' },
        select: { version: true, filters: true },
      });
      if (!row) return { site, version: 0, filters: [] };
      const filters = readCatalog(row.filters);
      if (filters) return { site, version: row.version, filters };
      this.logger.error({
        event: 'wrong-site-filters',
        site,
        version: row.version,
      });
      wrongVersion = row.version;
    }
  }

  /**
   * The parameters of the site for the filters of a site query. An item that the catalog does
   * not have is logged and gives no parameter: an error would stop the run of the site for all
   * customers (openspec change 261223-0913, FR1, FR2).
   */
  async paramsOf(
    site: SiteId,
    filters: readonly SiteFilter[],
  ): Promise<SiteParam[]> {
    if (filters.length === 0) return [];
    const catalog = (await this.active(site)).filters;
    for (const item of filters) {
      if (findCatalogOption(catalog, item)) continue;
      this.logger.error({
        event: 'unknown-site-filter',
        site,
        filter: item.name,
      });
    }
    return toSiteParams(catalog, filters);
  }

  /** The filters of each site for the form: no site key and no retired item (SF7). */
  async listActive(): Promise<SiteFilterGroup[]> {
    const catalogs = await Promise.all(
      SITE_IDS.map((site) => this.active(site)),
    );
    return catalogs.map(({ site, version, filters }) => ({
      site,
      version,
      filters: filters
        .filter((filter) => !filter.retired)
        .map(({ name, label, multiple, options }) => ({
          name,
          label,
          multiple,
          options: options
            .filter((option) => !option.retired)
            .map((option) => ({ value: option.value, label: option.label })),
        }))
        .filter((filter) => filter.options.length > 0),
    }));
  }

  /** The versions of the site, the newest first (SF9). */
  async listVersions(
    site: SiteId,
    page: PageQueryDto,
  ): Promise<{ items: CatalogVersion[]; total: number }> {
    const [rows, total] = await Promise.all([
      this.prisma.siteFilterCatalog.findMany({
        where: { site },
        orderBy: { version: 'desc' },
        take: page.take,
        skip: page.skip,
        select: VERSION_COLUMNS,
      }),
      this.prisma.siteFilterCatalog.count({ where: { site } }),
    ]);
    const items = rows.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
    }));
    return { items, total };
  }

  /** Saves the filters as the next version. An old version never changes (SF2, SF8). */
  async createVersion(
    site: SiteId,
    dto: CreateSiteFilterCatalogDto,
  ): Promise<CatalogVersion> {
    const { baseVersion, filters, note } = dto;
    const last = await this.prisma.siteFilterCatalog.findFirst({
      where: { site },
      orderBy: { version: 'desc' },
      select: { version: true },
    });
    if ((last?.version ?? 0) !== baseVersion) throw this.oldVersion(site);
    const active = await this.active(site);
    const problems = checkCatalogRules(site, active.filters, filters);
    if (problems.length > 0) {
      throw new CustomException(
        ErrorCodes.VALIDATION_FAILED,
        problems.join('; '),
        { details: { validation: problems } },
      );
    }
    // No row: another request saved this version at the same time.
    const [row] = await this.prisma.siteFilterCatalog.createManyAndReturn({
      data: [
        {
          site,
          version: baseVersion + 1,
          filters: filters.map(toJson),
          note: note ?? null,
        },
      ],
      skipDuplicates: true,
      select: VERSION_COLUMNS,
    });
    if (!row) throw this.oldVersion(site);
    return { ...row, createdAt: row.createdAt.toISOString() };
  }

  /** The 409 of a `baseVersion` that is not the last version (SF8). */
  private oldVersion(site: SiteId): CustomException {
    return new CustomException(
      ErrorCodes.RESOURCE_ALREADY_EXISTS,
      `baseVersion is not the last version of ${site}. Read the last version and edit it.`,
    );
  }
}
