import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import type { SearchRequest } from '@repo/shared';
import { CurrentUser } from '../common/auth/current-user.decorator.js';
import type { SessionUser } from '../common/auth/session-user.js';
import { IdParamDto } from '../common/dto/id-param.dto.js';
import { SaveSearchRequestDto } from './dto/save-search-request.dto.js';
import { SearchRequestService } from './search-request.service.js';

/** The search requests of the session user (openspec change 261223-0914). */
@Controller('search-requests')
export class SearchRequestController {
  constructor(private readonly searchRequests: SearchRequestService) {}

  @Get()
  list(@CurrentUser() user: SessionUser): Promise<SearchRequest[]> {
    return this.searchRequests.list(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: SessionUser,
    @Body() dto: SaveSearchRequestDto,
  ): Promise<SearchRequest> {
    return this.searchRequests.create(user.id, dto);
  }

  @Get(':id')
  read(
    @CurrentUser() user: SessionUser,
    @Param() { id }: IdParamDto,
  ): Promise<SearchRequest> {
    return this.searchRequests.get(user.id, id);
  }

  @Put(':id')
  update(
    @CurrentUser() user: SessionUser,
    @Param() { id }: IdParamDto,
    @Body() dto: SaveSearchRequestDto,
  ): Promise<SearchRequest> {
    return this.searchRequests.update(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser() user: SessionUser,
    @Param() { id }: IdParamDto,
  ): Promise<void> {
    return this.searchRequests.remove(user.id, id);
  }
}
