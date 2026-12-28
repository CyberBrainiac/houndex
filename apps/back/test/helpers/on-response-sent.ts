import type { INestApplication } from '@nestjs/common';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';

/**
 * Calls `callback` when the app sent a full response. The tests of the stop use the time of the
 * server: the client runs in the same process and reads the response only after the stop ended.
 */
export function onResponseSent(
  app: INestApplication,
  callback: () => void,
): void {
  const server = app.getHttpServer() as Server;
  server.on('request', (_req: IncomingMessage, res: ServerResponse) => {
    res.once('finish', callback);
  });
}
