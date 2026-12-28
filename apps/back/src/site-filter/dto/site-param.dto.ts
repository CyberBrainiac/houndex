import { IsIn } from 'class-validator';
import { SITE_IDS } from '../../site-query/site-query.types.js';
import type { SiteId } from '../../site-query/site-query.types.js';

/** The route parameter `site`: a site of the scraper (openspec change 261223-0912). */
export class SiteParamDto {
  @IsIn(SITE_IDS)
  site!: SiteId;
}
