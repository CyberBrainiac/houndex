import { Module } from '@nestjs/common';
import { ALERT_PORT } from './alert-port.js';
import { OutboxAlertService } from './outbox-alert.service.js';

/** The alerts of the worker: the port and its outbox (openspec change 261217-1355, AL1, AL2). */
@Module({
  providers: [
    OutboxAlertService,
    { provide: ALERT_PORT, useExisting: OutboxAlertService },
  ],
  exports: [ALERT_PORT],
})
export class AlertsModule {}
