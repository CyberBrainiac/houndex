import {
  Controller,
  HttpCode,
  Inject,
  Post,
  Req,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { Public } from '../common/auth/public.decorator.js';
import { EmailWebhookService } from './email-webhook.service.js';
import { verifyWebhookSignature } from './webhook-signature.js';

/** `RESEND_WEBHOOK_SECRET`, or `undefined`. */
export const WEBHOOK_SECRET = Symbol('WEBHOOK_SECRET');

/** The route that Resend calls (openspec change 261226-1417). */
@Controller('webhooks')
export class EmailWebhookController {
  constructor(
    private readonly events: EmailWebhookService,
    @Inject(WEBHOOK_SECRET) private readonly secret: string | undefined,
  ) {}

  /**
   * Public: the right comes from the signature of the raw body (WH1, SEC-01.15). It has no DTO,
   * because the global pipe refuses a field that Resend adds later (WH4). Resend takes only 200
   * as a success.
   */
  @Post('resend')
  @Public()
  @HttpCode(200)
  async receive(@Req() request: RawBodyRequest<Request>): Promise<void> {
    if (!this.secret) throw new ServiceUnavailableException();
    const headers = {
      id: request.get('svix-id'),
      timestamp: request.get('svix-timestamp'),
      signature: request.get('svix-signature'),
    };
    if (
      !request.rawBody ||
      !verifyWebhookSignature(this.secret, headers, request.rawBody)
    ) {
      throw new UnauthorizedException();
    }
    await this.events.handle(request.body);
  }
}
