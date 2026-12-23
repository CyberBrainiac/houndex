import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import type { SiteFilterGroup } from '@repo/shared';
import { Roles } from '../common/auth/roles.decorator.js';
import { PageQueryDto } from '../common/dto/page-query.dto.js';
import { CreateSiteFilterCatalogDto } from './dto/create-site-filter-catalog.dto.js';
import { SiteParamDto } from './dto/site-param.dto.js';
import { SiteFilterService } from './site-filter.service.js';
import type { CatalogVersion } from './site-filter.service.js';

/** The filters of the sites (openspec change 261223-0912, SF7–SF9). */
@Controller()
export class SiteFilterController {
  constructor(private readonly siteFilters: SiteFilterService) {}

  @Get('site-filters')
  list(): Promise<SiteFilterGroup[]> {
    return this.siteFilters.listActive();
  }

  // Admin functions: the role check is on the server (SEC-01.4).
  @Roles('admin')
  @Get('admin/site-filters/:site')
  versions(
    @Param() { site }: SiteParamDto,
    @Query() page: PageQueryDto,
  ): Promise<{ items: CatalogVersion[]; total: number }> {
    return this.siteFilters.listVersions(site, page);
  }

  @Roles('admin')
  @Post('admin/site-filters/:site')
  create(
    @Param() { site }: SiteParamDto,
    @Body() dto: CreateSiteFilterCatalogDto,
  ): Promise<CatalogVersion> {
    return this.siteFilters.createVersion(site, dto);
  }
}
