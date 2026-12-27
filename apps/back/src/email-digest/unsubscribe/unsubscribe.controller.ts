import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Public } from '../../common/auth/public.decorator.js';
import { UnsubscribeDto } from './dto/unsubscribe.dto.js';
import { UnsubscribeService } from './unsubscribe.service.js';

/** The unsubscribe link of the digest (openspec change 261226-1416). */
@Controller('email-digests')
export class UnsubscribeController {
  constructor(private readonly unsubscribes: UnsubscribeService) {}

  /** Public: the person clicks in an email and can have no session. The token gives the right (UN1). */
  @Post('unsubscribe')
  @Public()
  @HttpCode(204)
  unsubscribe(@Body() { token }: UnsubscribeDto): Promise<void> {
    return this.unsubscribes.unsubscribe(token);
  }
}
